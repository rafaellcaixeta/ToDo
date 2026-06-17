# RELATÓRIO DE DIAGNÓSTICO DE SEGURANÇA — INSECURE DATA STORAGE (OWASP M9)

```
Aplicação: Prioriza                           Versão: 1.0.0     Data: 16/06/2026
Auditor: Análise Estática (Claude Sonnet 4.6) Escopo: OWASP Mobile Top 10 — M9
Referência: OWASP Mobile Top 10 2024 — M9: Insecure Data Storage
```

---

## SUMÁRIO EXECUTIVO

| Severidade  | Quantidade |
|-------------|-----------|
| Crítico     | 0         |
| Alto        | 2         |
| Médio       | 1         |
| Baixo       | 2         |
| **Total**   | **5**     |

**Score geral de risco: Alto**

> Inventário completo de armazenamento da aplicação:
>
> | Mecanismo | Dados armazenados | Criptografia | Plataforma |
> |---|---|---|---|
> | expo-sqlite (`prioriza.db`) | nome, email, senha_hash, tarefas | ❌ Nenhuma | iOS + Android |
> | expo-secure-store | ID de sessão (integer) | ✅ Keychain/Keystore | iOS + Android |
> | sessionStorage | ID de sessão (integer) | ❌ Nenhuma | Web |
> | AsyncStorage | Não utilizado | — | — |
> | Clipboard | Não utilizado para dados sensíveis | — | — |
>
> O risco predominante é a ausência de criptografia no banco SQLite, que contém todos os dados pessoais e credenciais do usuário em plain text no sistema de arquivos do dispositivo.

---

## ACHADOS

---

### VULN-M9-001

```
ID: VULN-M9-001
Categoria OWASP: M9 — Insecure Data Storage
Severidade: ALTO
CWE: CWE-312 — Cleartext Storage of Sensitive Information
Componente afetado: src/banco/ — banco SQLite prioriza.db (não criptografado)
```

**Causa raiz:**
O banco de dados SQLite utilizado pelo Prioriza (`prioriza.db`) não possui criptografia em repouso. O banco é criado pelo `expo-sqlite` no diretório de dados privado da aplicação (`/data/data/com.prioriza.app/databases/` no Android, `Library/Application Support/` no iOS). Em dispositivos com root (Android) ou jailbreak (iOS), esse arquivo é acessível diretamente. Combinado com a falta de `allowBackup=false` (VULN-M8-001), o banco inteiro pode ser copiado via backup ADB sem qualquer restrição.

O banco contém:
- Tabela `usuarios`: nome completo, e-mail, hash SHA-256 sem salt da senha
- Tabela `tarefas`: títulos, descrições e datas — podem conter dados pessoais sensíveis

**Evidência:**
```typescript
// src/banco/conexao.ts (inferido de uso em tarefasConsultas.ts e usuariosConsultas.ts):
import * as SQLite from 'expo-sqlite'

// expo-sqlite v16 — abertura de banco sem opções de criptografia:
const banco = await SQLite.openDatabaseAsync('prioriza.db')
// ← sem opções de criptografia (expo-sqlite não suporta SQLCipher nativo)
// ← banco armazenado em plain text no filesystem

// Estrutura persistida em plain text:
// CREATE TABLE usuarios (
//   id INTEGER PRIMARY KEY, nome TEXT, email TEXT, senha_hash TEXT, criado_em TEXT
// )
// CREATE TABLE tarefas (
//   id INTEGER, usuario_id INTEGER, titulo TEXT, descricao TEXT,
//   data_vencimento TEXT, prioridade TEXT, status TEXT, ...
// )
```

**Comandos de ataque demonstrativos:**
```bash
# Dispositivo Android com root:
adb shell su -c "cat /data/data/com.prioriza.app/databases/prioriza.db" > prioriza.db

# Via backup ADB (sem root, com dispositivo desbloqueado):
adb backup -noapk com.prioriza.app -f backup.ab
# extrair e abrir o banco com sqlite3 ou DB Browser

# Conteúdo exposto:
# sqlite3 prioriza.db "SELECT nome, email, senha_hash FROM usuarios"
# → Rafael Silva | rafael@email.com | a665a45920422f9d417e4867efdc4fb8a04a1f3fff1fa07e998e86f7f7a27ae3
# (senha "abc123" em SHA-256 — quebrável em < 1 segundo)
```

**Impacto (CIA):**
- Confidencialidade: **Alto** — todos os dados de todos os usuários do dispositivo expostos
- Integridade: **Alto** — banco pode ser modificado diretamente (ex: alterar hash de senha, injetar tarefas)
- Disponibilidade: **Baixo**

**Recomendação:**
A solução ideal é usar SQLCipher (banco SQLite criptografado). No Expo Managed Workflow, isso requer um módulo nativo:

```bash
# Opção 1: expo-sqlite com criptografia (disponível no Expo SDK 53+):
npx expo install expo-sqlite@latest

# Verificar se versão instalada suporta SQLCipherOptions:
# expo-sqlite v15+ pode incluir suporte a SQLCipher em alguns builds

# Opção 2: react-native-quick-sqlite com SQLCipher
npx expo install react-native-quick-sqlite
# Requer expo prebuild (saindo do Managed Workflow)
```

Como alternativa dentro do Managed Workflow (sem módulo nativo adicional), criptografar os dados sensíveis individualmente antes de armazenar:

```typescript
// Criptografar email e nome antes de persistir (solução parcial):
import * as Crypto from 'expo-crypto'

// Nota: sem chave simétrica segura disponível no Managed Workflow sem native module,
// a solução completa requer eject para Bare Workflow + SQLCipher
```

A correção de VULN-M8-001 (`allowBackup: false`) é a mitigação de menor esforço e deve ser aplicada imediatamente como medida paliativa.

```
Prazo sugerido: Médio prazo (requer avaliação de migração para Bare Workflow)
Status: Pendente
```

---

### VULN-M9-002

```
ID: VULN-M9-002
Categoria OWASP: M9 — Insecure Data Storage
Severidade: ALTO
CWE: CWE-312 — Cleartext Storage of Sensitive Information / CWE-522 — Insufficiently Protected Credentials
Componente afetado: src/servicos/armazenamentoSeguro.web.ts + src/contextos/AutenticacaoContexto.tsx
```

**Causa raiz:**
Dois problemas sobrepostos na gestão do token de sessão:

1. **Na plataforma web**: o token de sessão é armazenado em `sessionStorage` (após correção VULN-M1-003). `sessionStorage` não tem criptografia e é acessível a qualquer JavaScript na mesma origem. Em um ataque XSS bem-sucedido, `sessionStorage.getItem('prioriza_usuario_id')` fornece o token de sessão ao atacante.

2. **Em todas as plataformas**: o valor armazenado é o ID inteiro do usuário (`"1"`, `"2"`, etc.). Mesmo no SecureStore nativo (iOS Keychain / Android Keystore), o token não possui entropia — um atacante com acesso ao SecureStore obtém um valor previsível que identifica unicamente o usuário sem qualquer verificação adicional.

(Referência cruzada com VULN-M1-002 e VULN-M1-003 — já documentados no relatório M1.)

**Evidência:**
```typescript
// src/servicos/armazenamentoSeguro.web.ts — após correção M1 (sessionStorage):
export async function definirItem(chave: string, valor: string): Promise<void> {
  sessionStorage.setItem(chave, valor)  // ← valor = "1", "2", "3"... sem entropia
}

// src/contextos/AutenticacaoContexto.tsx:
const CHAVE_SESSAO = 'prioriza_usuario_id'
await armazenamento.definirItem(CHAVE_SESSAO, String(resultado.dados.id))
// ← armazena ID inteiro sequencial, não token criptográfico
```

**Impacto (CIA):**
- Confidencialidade: **Alto** — token de sessão enumerável; XSS no web build expõe sessão
- Integridade: **Médio** — sem revogação de sessão
- Disponibilidade: **Baixo**

**Recomendação:**
Ver recomendação detalhada em VULN-M1-002: gerar token opaco de 256 bits e armazenar em SecureStore. A geração do token usa `Crypto.getRandomBytes(32)` já disponível via `expo-crypto`.

```
Prazo sugerido: Curto prazo
Status: Pendente (bloqueado por implementação de VULN-M1-002)
```

---

### VULN-M9-003

```
ID: VULN-M9-003
Categoria OWASP: M9 — Insecure Data Storage
Severidade: MÉDIO
CWE: CWE-532 — Insertion of Sensitive Information into Log File
Componente afetado: src/servicos/autenticacaoServico.ts — blocos catch sem censura
```

**Causa raiz:**
Os blocos `catch` em `autenticacaoServico.ts` suprimem erros silenciosamente (retornam mensagem genérica sem logar o erro original). Em desenvolvimento, o React Native encaminha erros não capturados para o Logcat (Android) e Console (iOS). Se um erro interno ocorrer com dados de usuário na stack (ex: erro de constraint SQLite incluindo o valor do e-mail duplicado), o stack trace completo pode ser visível no Logcat mesmo em builds de produção no modo de desenvolvimento.

**Evidência:**
```typescript
// src/servicos/autenticacaoServico.ts — linha 25-27:
  } catch {
    return { sucesso: false, erro: 'Não foi possível criar a conta. Tente novamente.' }
    // ← erro original suprimido — correto para produção
    // ← mas em desenvolvimento: React Native pode logar o erro original automaticamente
  }

// Potencial stack trace no Logcat:
// Error: UNIQUE constraint failed: usuarios.email
//   → exposição do valor do email que causou o conflito
//   → visível via: adb logcat | grep "ReactNativeJS"
```

**Impacto (CIA):**
- Confidencialidade: **Médio** — dados de usuário podem aparecer em logs de desenvolvimento
- Integridade: **Baixo**
- Disponibilidade: **Baixo**

**Vetor de ataque:**
Aplicável apenas a builds de desenvolvimento distribuídos (testadores internos, QA). Em builds de produção com Hermes, os logs são suprimidos. Em desenvolvimento, `adb logcat` com o device conectado mostra todos os logs do React Native.

**Recomendação:**
Usar `__DEV__` para logging condicional e nunca logar dados de usuário:

```typescript
// src/servicos/autenticacaoServico.ts
  } catch (erro) {
    if (__DEV__) {
      // Log sem dados de usuário — apenas tipo de erro:
      console.error('[autenticacaoServico] Erro ao criar conta:', erro instanceof Error ? erro.name : 'Erro desconhecido')
    }
    return { sucesso: false, erro: 'Não foi possível criar a conta. Tente novamente.' }
  }
```

```
Prazo sugerido: Médio prazo
Status: Pendente
```

---

### VULN-M9-004

```
ID: VULN-M9-004
Categoria OWASP: M9 — Insecure Data Storage
Severidade: BAIXO
CWE: CWE-200 — Exposure of Sensitive Information to an Unauthorized Actor
Componente afetado: app/ — ausência de proteção de screenshots (app switcher)
```

**Causa raiz:**
O sistema operacional iOS e Android criam automaticamente screenshots das aplicações para exibição no app switcher (tela de apps recentes). Estas screenshots são armazenadas no sistema de arquivos do dispositivo. As telas de lista de tarefas e histórico podem conter informações pessoais que serão visíveis no app switcher para qualquer pessoa com acesso físico ao dispositivo. (Referência cruzada com VULN-M7-003.)

**Evidência:**
```
iOS: screenshot armazenada em:
  /private/var/mobile/Containers/Data/Application/<UUID>/Library/SplashBoard/Snapshots/
  → acessível com jailbreak

Android: screenshot do app switcher disponível via:
  /data/system/recent_tasks/<task_id>/thumbnail.png
  → acessível com root

Dados potencialmente capturados:
  - Lista de tarefas com títulos e descrições
  - E-mail do usuário (se exibido em alguma tela)
  - Tarefas com informações pessoais na descrição
```

**Recomendação:**
Para iOS, `expo-screen-capture` ou `AppState` listener para blurring:

```typescript
// app/_layout.tsx — ocultar conteúdo ao entrar em background:
import { AppState } from 'react-native'

// Alternativa: usar expo-screen-capture para bloquear screenshots:
import * as ScreenCapture from 'expo-screen-capture'

useEffect(() => {
  ScreenCapture.preventScreenCaptureAsync()
  return () => ScreenCapture.allowScreenCaptureAsync()
}, [])
```

```
Prazo sugerido: Baixo — pós-MVP
Status: Pendente
```

---

### VULN-M9-005

```
ID: VULN-M9-005
Categoria OWASP: M9 — Insecure Data Storage
Severidade: BAIXO
CWE: CWE-312 — Cleartext Storage of Sensitive Information
Componente afetado: src/servicos/armazenamentoSeguro.web.ts — sessionStorage no build web
```

**Causa raiz:**
No build web (`expo web`), os dados de sessão usam `sessionStorage` após a correção VULN-M1-003. Embora `sessionStorage` seja mais seguro que `localStorage` (limpo ao fechar a aba), ele continua exposto a JavaScript da mesma origem. O próprio DevTools do navegador pode listar o conteúdo: `sessionStorage.getItem('prioriza_usuario_id')`. Para o build web, não existe equivalente ao iOS Keychain / Android Keystore — qualquer JavaScript da origem pode acessar `sessionStorage`.

**Evidência:**
```typescript
// src/servicos/armazenamentoSeguro.web.ts (após correção M1):
export async function obterItem(chave: string): Promise<string | null> {
  return sessionStorage.getItem(chave)  // ← sem criptografia adicional
}

// No DevTools do browser:
// > sessionStorage.getItem('prioriza_usuario_id')
// → "3"  ← exposto sem qualquer barreira
```

**Impacto (CIA):**
- Confidencialidade: **Baixo** — token de sessão (ID inteiro) exposto, mas apenas para scripts da mesma origem
- Integridade: **Baixo**
- Disponibilidade: **Baixo**

**Recomendação:**
Mitigação complementar: após a implementação do token opaco (VULN-M1-002), o valor exposto no `sessionStorage` passa de `"3"` (ID previsível) para uma string de 64 caracteres hexadecimais — aumentando significativamente a segurança mesmo sem criptografia do sessionStorage.

Para o build web em ambiente de alta segurança, considerar cookies `HttpOnly; Secure; SameSite=Strict` em vez de `sessionStorage` — requer um servidor backend mínimo para emissão de cookies.

```
Prazo sugerido: Baixo — limitação documentada do build web
Status: Pendente (mitigado pela correção VULN-M1-002)
```

---

## VERIFICAÇÕES NEGATIVAS (sem achados)

| Verificação | Resultado |
|---|---|
| `AsyncStorage` para dados sensíveis | ✅ AsyncStorage não utilizado no projeto |
| Credenciais armazenadas em preferências do sistema (SharedPreferences) | ✅ Não utilizado — app usa expo-secure-store para sessão |
| Dados sensíveis em arquivos de cache | ✅ Nenhum cache explícito de dados sensíveis encontrado |
| SD card / armazenamento externo | ✅ Nenhum acesso a armazenamento externo encontrado |
| Dados sensíveis em cookies não seguros | ✅ N/A — app não usa cookies (exceto build web, documentado) |
| Arquivos de log com dados de usuário | ✅ Catch blocks suprimem dados de usuário em produção |
| Clipboard com dados sensíveis | ✅ Nenhum uso de clipboard encontrado no código |
| Dados em campos de formulário no histórico do sistema | ✅ Campos de senha usam `secureTextEntry={true}` |
| Informações sensíveis em URLs (query params) | ✅ URLs de rota usam apenas IDs numéricos, sem dados sensíveis |
| Realm / WatermelonDB / outros ORMs sem criptografia | ✅ Apenas expo-sqlite é utilizado |

---

## PLANO DE REMEDIAÇÃO

**Prioridade 1 — Imediato:**
Aplicar VULN-M8-001 (`allowBackup: false` no `app.json`) como mitigação imediata de VULN-M9-001 — impede que o banco SQLite seja copiado via backup ADB.

**Prioridade 2 — Curto prazo:**
VULN-M9-002 — Implementar token de sessão opaco (VULN-M1-002). Substitui o ID sequencial por 256 bits de entropia, reduzindo o impacto de exposição do SecureStore/sessionStorage.

**Prioridade 3 — Médio prazo:**
VULN-M9-001 — Avaliar migração para Bare Workflow com SQLCipher. Esta é a correção mais impactante mas também a mais complexa. Como alternativa dentro do Managed Workflow, criptografar campos individuais sensíveis (email, senha_hash) antes de inserir no banco.

VULN-M9-003 — Adicionar logging condicional com `__DEV__` sem expor dados de usuário.

**Prioridade 4 — Baixo prazo:**
VULN-M9-004 / VULN-M9-005 — Screenshots e sessionStorage.

**Resumo do risco M9:**
```
Estado atual: Alto: 2 | Médio: 1 | Baixo: 2 (5 total)
Vulnerabilidade dominante: banco SQLite sem criptografia + allowBackup=true
Mitigação imediata disponível: allowBackup=false (1 linha no app.json)
Correção definitiva: SQLCipher (requer avaliação de Bare Workflow)
```
