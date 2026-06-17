# RELATÓRIO DE DIAGNÓSTICO DE SEGURANÇA — REACT NATIVE

```
Aplicação: Prioriza                           Versão: 1.0.0     Data: 16/06/2026
Auditor: Análise Estática (Claude Sonnet 4.6) Escopo: OWASP Mobile Top 10 — M1
```

---

## SUMÁRIO EXECUTIVO

| Severidade | Quantidade |
|------------|-----------|
| Crítico    | 1         |
| Alto       | 1         |
| Médio      | 1         |
| Baixo      | 1         |
| **Total**  | **4**     |

**Score geral de risco: Crítico**

---

## ACHADOS

---

### VULN-M1-001

```
ID: VULN-M1-001
Categoria OWASP: M1 — Improper Credential Usage
Severidade: CRÍTICO
CWE: CWE-916 — Use of Password Hash With Insufficient Computational Effort
Componente afetado: src/servicos/autenticacaoServico.ts — função gerarHash (linha 6–8)
```

**Causa raiz:**
Senhas são armazenadas usando SHA-256 puro, sem salt e sem iterações. SHA-256 é um algoritmo de hash genérico de alta velocidade (bilhões de hashes/segundo em GPU moderna), não projetado para derivação de senhas. A ausência de salt permite que a mesma senha sempre produza o mesmo digest, tornando o banco inteiro vulnerável a ataques de dicionário e rainbow tables.

**Evidência:**
```typescript
// src/servicos/autenticacaoServico.ts — linha 6-8
async function gerarHash(senha: string): Promise<string> {
  return Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, senha)
}

// src/banco/consultas/usuariosConsultas.ts — linha 29
'INSERT INTO usuarios (nome, email, senha_hash, criado_em) VALUES (?, ?, ?, ?)'
// senhaHash = SHA256(senha) sem salt → valor determinístico
```

**Impacto (CIA):**
- Confidencialidade: **Alto** — senhas recuperadas via offline attack revelam credenciais reais (reutilização em outros serviços)
- Integridade: **Alto** — acesso total à conta comprometida
- Disponibilidade: **Baixo**

**Vetor de ataque:**
Atacante obtém acesso físico ao dispositivo Android/iOS ou ao arquivo `prioriza.db` (via backup não criptografado) → extrai a tabela `usuarios` → usa hashcat/john para fazer crack em minutos de todas as senhas com dicionário comum. Dois usuários com a mesma senha terão hashes idênticos, confirmando a vulnerabilidade.

**Recomendação:**
Substituir SHA-256 por PBKDF2 com salt aleatório de 16 bytes. A biblioteca `@noble/hashes` é pure-JS e funciona em Expo Managed Workflow sem native bridging:

```typescript
// Instalar: npx expo install @noble/hashes
import { pbkdf2 } from '@noble/hashes/pbkdf2'
import { sha256 } from '@noble/hashes/sha256'
import * as Crypto from 'expo-crypto'

async function gerarHash(senha: string): Promise<string> {
  const saltBytes = Crypto.getRandomBytes(16)
  const saltHex = Buffer.from(saltBytes).toString('hex')
  const chave = pbkdf2(sha256, senha, saltHex, { c: 210_000, dkLen: 32 })
  const hashHex = Buffer.from(chave).toString('hex')
  return `pbkdf2:${saltHex}:${hashHex}`  // formato: algoritmo:salt:hash
}

async function verificarSenha(senha: string, armazenado: string): Promise<boolean> {
  const [, saltHex] = armazenado.split(':')
  const candidato = await gerarHash_com_salt(senha, saltHex)
  return candidato === armazenado
}
```

O formato `pbkdf2:salt:hash` armazenado na coluna `senha_hash` permite migração incremental (testar prefixo ao autenticar).

```
Prazo sugerido: Imediato (antes de qualquer release)
Status: Pendente
```

---

### VULN-M1-002

```
ID: VULN-M1-002
Categoria OWASP: M1 — Improper Credential Usage
Severidade: ALTO
CWE: CWE-287 — Improper Authentication / CWE-330 — Use of Insufficiently Random Values
Componente afetado: src/contextos/AutenticacaoContexto.tsx — linhas 8, 46, 55
```

**Causa raiz:**
O token de sessão persistido no SecureStore/localStorage é simplesmente o ID inteiro do usuário no banco de dados (`prioriza_usuario_id = "3"`). Um identificador sequencial previsível não constitui um token de autenticação — não possui entropia, não tem validade e não é revogável individualmente.

**Evidência:**
```typescript
// src/contextos/AutenticacaoContexto.tsx

const CHAVE_SESSAO = 'prioriza_usuario_id'  // linha 8

// Linha 46 — ao criar conta:
await armazenamento.definirItem(CHAVE_SESSAO, String(resultado.dados.id))
//                                            ^^^^^^^^^^^^^^^^^^^^^^^^
//                                            Armazena "1", "2", "3"... — previsível

// Linha 30-34 — ao restaurar sessão: apenas verifica se o ID existe no banco
const idSalvo = await armazenamento.obterItem(CHAVE_SESSAO)
if (idSalvo) {
  const usuario = await usuariosConsultas.buscarPorId(Number(idSalvo))
  // Qualquer ID válido = sessão autenticada. Sem validade, sem token opaco.
}
```

**Impacto (CIA):**
- Confidencialidade: **Alto** — acesso ao SecureStore (jailbreak/root) fornece acesso imediato a qualquer conta por enumeração de ID
- Integridade: **Médio** — sem revogação de sessão individual (logout em um dispositivo não invalida outros)
- Disponibilidade: **Baixo**

**Vetor de ataque:**
Em dispositivo com jailbreak/root o conteúdo do SecureStore pode ser lido. Um valor como `"2"` é suficiente para personificar o usuário de ID 2. Adicionalmente, sem expiração, uma sessão permanece válida indefinidamente mesmo após troca de senha.

**Recomendação:**
Gerar um token opaco criptograficamente aleatório (32 bytes = 256 bits de entropia) e armazená-lo em uma tabela de sessões com `usuario_id` e `expira_em`:

```typescript
// Gerar token ao autenticar:
const bytes = Crypto.getRandomBytes(32)
const token = Array.from(bytes)
  .map(b => b.toString(16).padStart(2, '0'))
  .join('')  // 64 chars hex, 256 bits de entropia

// Persistir token (não o ID) no SecureStore:
await armazenamento.definirItem('prioriza_sessao_token', token)

// Tabela de sessões no SQLite:
// CREATE TABLE sessoes (
//   token      TEXT PRIMARY KEY,
//   usuario_id INTEGER NOT NULL,
//   expira_em  TEXT    NOT NULL,
//   FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
// );

// Ao restaurar sessão, validar token E expiração:
const token = await armazenamento.obterItem('prioriza_sessao_token')
const sessao = await sessaoConsultas.buscarPorToken(token)
if (!sessao || new Date(sessao.expira_em) < new Date()) {
  await armazenamento.removerItem('prioriza_sessao_token')
  return  // sessão inválida ou expirada
}
```

```
Prazo sugerido: Curto prazo (sprint atual)
Status: Pendente
```

---

### VULN-M1-003

```
ID: VULN-M1-003
Categoria OWASP: M1 — Improper Credential Usage
Severidade: MÉDIO
CWE: CWE-922 — Insecure Storage of Sensitive Information
Componente afetado: src/servicos/armazenamentoSeguro.web.ts — todas as linhas
```

**Causa raiz:**
O wrapper para a plataforma web usa `localStorage` em vez de uma API de armazenamento seguro. `localStorage` é acessível por qualquer JavaScript executado na mesma origem (incluindo scripts de terceiros injetados via XSS), não possui criptografia em repouso e é preservado indefinidamente pelo browser. Contrasta com o wrapper nativo (`armazenamentoSeguro.ts`) que usa `expo-secure-store`, o qual utiliza iOS Keychain e Android Keystore.

**Evidência:**
```typescript
// src/servicos/armazenamentoSeguro.web.ts — linhas 1-11
export async function obterItem(chave: string): Promise<string | null> {
  return localStorage.getItem(chave)   // ← sem criptografia, exposto a XSS
}
export async function definirItem(chave: string, valor: string): Promise<void> {
  localStorage.setItem(chave, valor)   // ← token de sessão em plain text
}

// src/servicos/armazenamentoSeguro.ts (nativo) — para comparação:
import * as SecureStore from 'expo-secure-store'
// iOS Keychain / Android Keystore — cifrado pelo OS
```

**Impacto (CIA):**
- Confidencialidade: **Médio** — dados expostos a ataques XSS no build web; risco menor no build nativo
- Integridade: **Baixo**
- Disponibilidade: **Baixo**

**Vetor de ataque:**
Aplicável apenas ao build web (`expo web`). Um script malicioso injetado via XSS executa `localStorage.getItem('prioriza_usuario_id')` e obtém o identificador de sessão sem qualquer restrição de acesso.

**Recomendação:**
Para o build web, mitigar em duas frentes complementares:

```typescript
// 1. Preferir sessionStorage (limpo ao fechar a aba) para sessões temporárias:
export async function definirItem(chave: string, valor: string): Promise<void> {
  sessionStorage.setItem(chave, valor)
}

// 2. Combinado com a correção VULN-M1-002, armazenar apenas o token opaco:
//    localStorage conterá apenas: "a3f8...b2c1" (256 bits) — sem informação direta de identidade

// 3. Adicionar cabeçalho CSP no servidor para mitigar XSS:
// Content-Security-Policy: default-src 'self'; script-src 'self'
```

```
Prazo sugerido: Médio prazo
Status: Pendente
```

---

### VULN-M1-004

```
ID: VULN-M1-004
Categoria OWASP: M1 — Improper Credential Usage
Severidade: BAIXO
CWE: CWE-798 — Use of Hard-coded Credentials
Componente afetado: tests/e2e/autenticacao.spec.ts:6 / tests/e2e/tarefas.spec.ts:6
```

**Causa raiz:**
Senhas de teste estão hardcoded como strings literais nos arquivos de especificação E2E e são commitadas no repositório. Embora sejam credenciais para um ambiente de teste local (sem backend), a prática normaliza a presença de senhas no código-fonte e pode acionar ferramentas de SAST que escaneiam vazamentos em repositórios.

**Evidência:**
```typescript
// tests/e2e/autenticacao.spec.ts — linha 6
const SENHA_BASE = 'Senha@123'

// tests/e2e/tarefas.spec.ts — linha 6
const SENHA = 'Senha@123'
```

**Impacto (CIA):**
- Confidencialidade: **Baixo** — credenciais de teste, sem acesso a sistemas reais
- Integridade: **Baixo**
- Disponibilidade: **Baixo**

**Vetor de ataque:**
Ferramenta de scan de segredos (truffleHog, git-secrets, GitHub secret scanning) pode gerar alertas falsos-positivos, poluindo pipelines de CI/CD. Em projetos maiores, o padrão pode se replicar para credenciais reais.

**Recomendação:**
```typescript
// .env.test (adicionado ao .gitignore)
TEST_SENHA=Senha@123
TEST_EMAIL_BASE=base@prioriza.test

// tests/e2e/autenticacao.spec.ts
const SENHA_BASE = process.env.TEST_SENHA ?? 'Senha@123'

// .gitignore já cobre o padrão .env* ✓
```

```
Prazo sugerido: Médio prazo
Status: Pendente
```

---

## VERIFICAÇÕES NEGATIVAS (sem achados)

| Verificação | Resultado |
|---|---|
| Credenciais hardcoded no código de produção (`src/`) | ✅ Nenhuma encontrada |
| `console.log` com dados sensíveis | ✅ Nenhum no código de produção |
| Arquivos `.env` commitados | ✅ `.gitignore` cobre `.env` e `.env.local` |
| Certificados/chaves privadas (`.pem`, `.key`, `.p12`, `.pfx`) | ✅ Nenhum no repositório |
| `app.json` com secrets | ✅ Apenas configuração de build, sem valores sensíveis |
| `AsyncStorage` para dados de autenticação | ✅ Não utilizado; projeto usa `expo-secure-store` |

---

## PLANO DE REMEDIAÇÃO

**Prioridade 1 — Imediato (Críticos):**
VULN-M1-001 — Substituir `SHA256(senha)` por `PBKDF2(senha, salt, 210.000 iterações)` usando `@noble/hashes`. Requer migração de schema: acrescentar coluna `algoritmo_hash` na tabela `usuarios` para suportar senhas antigas durante transição. Nenhum dado de usuário é perdido — na próxima autenticação bem-sucedida o hash é atualizado.

**Prioridade 2 — Curto prazo (Altos):**
VULN-M1-002 — Substituir ID inteiro por token opaco de 256 bits. Criar tabela `sessoes (token, usuario_id, expira_em)`. Adicionar lógica de expiração (ex: 30 dias) e renovação automática ao restaurar sessão.

**Prioridade 3 — Médio prazo (Médios/Baixos):**
VULN-M1-003 — Migrar `armazenamentoSeguro.web.ts` para `sessionStorage` ou aceitar como limitação documentada do build web, com mitigação via CSP.
VULN-M1-004 — Externalizar credenciais de teste para `.env.test` e validar que `.gitignore` continua cobrindo o padrão `.env*`.

**Re-auditoria sugerida após:** implementação das correções de VULN-M1-001 e VULN-M1-002.
