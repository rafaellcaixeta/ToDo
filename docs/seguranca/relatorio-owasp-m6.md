# RELATÓRIO DE DIAGNÓSTICO DE SEGURANÇA — PRIVACY CONTROLS (OWASP M6)

```
Aplicação: Prioriza                           Versão: 1.0.0     Data: 16/06/2026
Auditor: Análise Estática (Claude Sonnet 4.6) Escopo: OWASP Mobile Top 10 — M6
Referência: OWASP Mobile Top 10 2024 — M6: Inadequate Privacy Controls
Legislação: LGPD (Lei 13.709/2018) | GDPR (Regulamento 2016/679/UE)
```

---

## SUMÁRIO EXECUTIVO

| Severidade  | Quantidade |
|-------------|-----------|
| Crítico     | 0         |
| Alto        | 0         |
| Médio       | 3         |
| Baixo       | 2         |
| **Total**   | **5**     |

**Score geral de risco: Médio**

> Inventário de dados pessoais coletados pelo Prioriza:
> - **Nome completo** — fornecido na criação de conta, armazenado na tabela `usuarios`
> - **Endereço de e-mail** — identificador único, armazenado em plain text na tabela `usuarios`
> - **Senha (hash)** — SHA-256 sem salt, armazenada na tabela `usuarios`
> - **Tarefas** (título, descrição, datas, prioridade) — podem conter informações pessoais sensíveis inseridas voluntariamente pelo usuário
>
> Dados **não** coletados: localização, câmera, microfone, contatos, identificadores de dispositivo, dados biométricos, analytics comportamentais.
>
> Contexto LGPD: o Prioriza processa dados pessoais (nome e e-mail são dados pessoais nos termos do Art. 5º, I da LGPD). A base legal aplicável é o consentimento (Art. 7º, I). A aplicação não possui política de privacidade, formulário de consentimento nem mecanismos para exercício dos direitos do titular.

---

## ACHADOS

---

### VULN-M6-001

```
ID: VULN-M6-001
Categoria OWASP: M6 — Inadequate Privacy Controls
Severidade: MÉDIO
CWE: CWE-359 — Exposure of Private Personal Information to an Unauthorized Actor
Referência legal: LGPD Art. 9º (transparência), Art. 5º, XII (consentimento)
Componente afetado: app/(auth)/criar-conta.tsx — fluxo de criação de conta
```

**Causa raiz:**
A tela de criação de conta (`criar-conta.tsx`) coleta nome, e-mail e senha sem apresentar qualquer aviso sobre o processamento de dados pessoais, finalidade da coleta, período de retenção ou mecanismo para revogação do consentimento. A LGPD (Art. 9º) exige que o titular seja informado antes da coleta sobre: finalidade específica, forma e duração do tratamento, identificação do controlador, uso compartilhado (se aplicável), responsabilidades e direitos do titular.

**Evidência:**
```
Campos coletados em app/(auth)/criar-conta.tsx:
  - nome (TextInput)
  - email (TextInput)
  - senha (TextInput secureTextEntry)
  - confirmarSenha (TextInput secureTextEntry)

Ausente na tela:
  ❌ Texto "Ao criar conta, você concorda com nossa Política de Privacidade"
  ❌ Link para política de privacidade
  ❌ Checkbox de consentimento explícito
  ❌ Informação sobre uso e armazenamento local dos dados

// Nenhum arquivo de política de privacidade encontrado em assets/, docs/ ou na UI
```

**Impacto:**
- Conformidade LGPD: **Alto** — coleta de dados pessoais sem base legal documentada ou informação ao titular
- Risco regulatório: ANPD pode aplicar sanção de advertência ou multa (Art. 52, LGPD)
- Confiança do usuário: usuário não sabe que nome e e-mail são armazenados localmente no dispositivo

**Recomendação:**
Adicionar aviso de privacidade na tela de criação de conta:

```tsx
// app/(auth)/criar-conta.tsx — adicionar antes do botão de submit:
<Text style={estilos.avisoPrivacidade}>
  Ao criar sua conta, seus dados (nome e e-mail) serão armazenados
  localmente neste dispositivo. Você pode excluir sua conta e todos
  os dados a qualquer momento nas configurações do app.
</Text>
```

Criar arquivo `docs/politica-privacidade.md` documentando:
- Controlador (desenvolvedor/instituição)
- Dados coletados e finalidade
- Período de retenção (enquanto a conta existir no dispositivo)
- Direitos do titular (acesso, exclusão, portabilidade)
- Contato do DPO (encarregado)

```
Prazo sugerido: Médio prazo (antes de publicação nas stores)
Status: Pendente
```

---

### VULN-M6-002

```
ID: VULN-M6-002
Categoria OWASP: M6 — Inadequate Privacy Controls
Severidade: MÉDIO
CWE: CWE-359 — Exposure of Private Personal Information
Referência legal: LGPD Art. 18 (direitos do titular), Art. 18, VI (exclusão de dados)
Componente afetado: src/servicos/autenticacaoServico.ts — ausência de função deleteAccount
```

**Causa raiz:**
A aplicação não oferece mecanismo para que o usuário exclua sua conta e todos os dados associados. A LGPD (Art. 18, VI) garante ao titular o direito de solicitar a eliminação dos dados tratados com base no consentimento. O portfólio de funcionalidades atual (login, criação de conta, CRUD de tarefas) não inclui "excluir conta" nem "exportar meus dados". Mesmo sendo um app local (sem backend), os dados persistem no banco SQLite do dispositivo indefinidamente.

**Evidência:**
```
Funções em src/servicos/autenticacaoServico.ts:
  ✅ criarConta(dados)
  ✅ autenticar(email, senha)
  ❌ excluirConta(usuarioId)  ← ausente

Tabelas que deveriam ser limpas ao excluir conta:
  - DELETE FROM tarefas WHERE usuario_id = ?
  - DELETE FROM usuarios WHERE id = ?
  - [quando implementado] DELETE FROM sessoes WHERE usuario_id = ?

Nenhuma opção "Excluir conta" encontrada em:
  - app/(app)/(tabs)/ (telas de navegação principal)
  - Nenhuma tela de configurações/perfil existe no projeto
```

**Impacto:**
- Conformidade LGPD: **Alto** — direito à eliminação não implementado
- Privacidade prática: dados do usuário permanecem no dispositivo sem controle do titular, mesmo após desinstalação não permanente (backup ADB pode preservar o banco SQLite)

**Recomendação:**
Implementar função de exclusão de conta:

```typescript
// src/servicos/autenticacaoServico.ts
export async function excluirConta(usuarioId: number): Promise<Resultado<void>> {
  try {
    await banco.runAsync('DELETE FROM tarefas WHERE usuario_id = ?', [usuarioId])
    await banco.runAsync('DELETE FROM usuarios WHERE id = ?', [usuarioId])
    await armazenamento.removerItem(CHAVE_SESSAO)
    return { sucesso: true, dados: undefined }
  } catch {
    return { sucesso: false, erro: 'Não foi possível excluir a conta.' }
  }
}
```

Adicionar tela de "Configurações" com a opção "Excluir minha conta" com confirmação por senha.

```
Prazo sugerido: Médio prazo
Status: Pendente
```

---

### VULN-M6-003

```
ID: VULN-M6-003
Categoria OWASP: M6 — Inadequate Privacy Controls
Severidade: MÉDIO
CWE: CWE-312 — Cleartext Storage of Sensitive Information
Referência legal: LGPD Art. 46 (medidas de segurança)
Componente afetado: src/banco/consultas/usuariosConsultas.ts — tabela usuarios
```

**Causa raiz:**
O endereço de e-mail dos usuários é armazenado em plain text na tabela `usuarios` do banco SQLite sem qualquer pseudonimização ou tokenização. O e-mail é um dado pessoal (LGPD Art. 5º, I) e ao mesmo tempo é usado como identificador de login. O banco não está criptografado (ver também VULN-M9-001), tornando o e-mail diretamente legível por qualquer processo com acesso ao arquivo `prioriza.db`.

**Evidência:**
```sql
-- Estrutura da tabela usuarios (inferida de usuariosConsultas.ts):
CREATE TABLE usuarios (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  nome       TEXT    NOT NULL,          -- PII: nome completo em plain text
  email      TEXT    UNIQUE NOT NULL,   -- PII: e-mail em plain text
  senha_hash TEXT    NOT NULL,          -- hash SHA-256 sem salt
  criado_em  TEXT    NOT NULL
)

-- src/banco/consultas/usuariosConsultas.ts — busca por email:
'SELECT * FROM usuarios WHERE email = ?'
-- email completo retornado e mantido em memória durante toda a sessão
```

**Impacto (CIA):**
- Confidencialidade: **Médio** — e-mails expostos a qualquer acesso físico ao dispositivo ou backup
- Integridade: **Baixo**
- LGPD: e-mails são dados pessoais — sua exposição constitui incidente de privacidade

**Recomendação:**
A correção ideal (criptografia do banco com SQLCipher) está documentada em VULN-M9-001. Como medida complementar de privacy-by-design, considerar o armazenamento de um hash do e-mail como identificador interno (mantendo o e-mail original apenas para exibição ao próprio usuário):

```typescript
// Usar SHA-256 do email (normalizado) como chave de busca interna:
const emailNormalizado = email.toLowerCase().trim()
const emailHash = await Crypto.digestStringAsync(
  Crypto.CryptoDigestAlgorithm.SHA256, emailNormalizado
)
// Busca por hash em vez de plain text
```

Esta abordagem reduz o impacto de exposição do banco sem quebrar a funcionalidade de login.

```
Prazo sugerido: Longo prazo (pós-MVP)
Status: Pendente
```

---

### VULN-M6-004

```
ID: VULN-M6-004
Categoria OWASP: M6 — Inadequate Privacy Controls
Severidade: BAIXO
CWE: CWE-359 — Exposure of Private Personal Information
Componente afetado: app/(app)/(tabs)/index.tsx, historico.tsx — exibição de tarefas
```

**Causa raiz:**
Tarefas podem conter informações pessoais sensíveis inseridas voluntariamente pelo usuário no campo `descricao` (ex: dados médicos, financeiros, de relacionamento). A aplicação não oferece qualquer mecanismo de proteção adicional para tarefas marcadas como "privadas" nem requer reautenticação para acesso às telas de listagem após período de inatividade. Qualquer pessoa com o dispositivo desbloqueado pode visualizar todo o conteúdo.

**Evidência:**
```
Campos de tarefa sem classificação de sensibilidade:
  - titulo: TEXT — pode conter informações sensíveis
  - descricao: TEXT — sem limite de sensibilidade do conteúdo

Controles de acesso após autenticação inicial:
  ❌ Sem lock automático por inatividade
  ❌ Sem reautenticação para visualizar tarefas
  ❌ Sem campo "privado" para tarefas sensíveis
  ❌ Sem proteção de tela (FLAG_SECURE)
```

**Impacto (CIA):**
- Confidencialidade: **Baixo** — dado que a autenticação inicial existe; risco apenas em dispositivo desbloqueado
- Privacidade: baixo impacto pois é app local, porém dados podem ser expostos ao emprestador do dispositivo

**Recomendação:**
Implementar lock automático por inatividade e proteção de tela (ver também VULN-M7-003):

```typescript
// Configuração de app timeout (ex: 5 minutos sem interação):
// Em app/_layout.tsx, monitorar AppState changes:
import { AppState } from 'react-native'

AppState.addEventListener('change', (state) => {
  if (state === 'background') {
    registrarTempoBackground(Date.now())
  }
  if (state === 'active') {
    const elapsed = Date.now() - obterTempoBackground()
    if (elapsed > 5 * 60 * 1000) {
      deslogar()  // sessão expirou por inatividade
    }
  }
})
```

```
Prazo sugerido: Baixo — pós-MVP
Status: Pendente
```

---

### VULN-M6-005

```
ID: VULN-M6-005
Categoria OWASP: M6 — Inadequate Privacy Controls
Severidade: BAIXO
CWE: CWE-359 — Exposure of Private Personal Information
Componente afetado: app/(auth)/login.tsx — mensagens de erro de autenticação
```

**Causa raiz:**
As mensagens de erro de login retornadas por `autenticacaoServico.ts` são genéricas (`'E-mail ou senha incorretos'`), o que é positivo do ponto de vista de segurança. Porém, a mensagem de criação de conta (`'Este e-mail já está sendo utilizado'`) confirma a existência de um e-mail cadastrado, permitindo enumeração de usuários. Em um contexto de app local este impacto é mínimo (apenas o dono do dispositivo consegue testar), mas é uma fraqueza de design de privacidade documentável.

**Evidência:**
```typescript
// src/servicos/autenticacaoServico.ts — linha 13-14
if (emailExistente) {
  return { sucesso: false, erro: 'Este e-mail já está sendo utilizado' }
  // ↑ confirma existência do e-mail cadastrado — user enumeration
}

// Comparar com o padrão correto do login (linha 34-36):
if (!usuario) {
  return { sucesso: false, erro: 'E-mail ou senha incorretos' }
  // ✅ mensagem genérica — não confirma se email existe
}
```

**Impacto (CIA):**
- Confidencialidade: **Baixo** — impacto praticamente nulo em app local sem compartilhamento de dados
- Privacidade: mínimo — apenas o usuário do dispositivo pode realizar a enumeração

**Recomendação:**
Padronizar a mensagem de erro para não confirmar existência de conta:

```typescript
// src/servicos/autenticacaoServico.ts
if (emailExistente) {
  return { sucesso: false, erro: 'Não foi possível criar a conta. Verifique os dados informados.' }
}
```

Esta mudança não afeta a UX negativamente, pois o usuário que tenta criar conta com email duplicado já conhece o email — a mensagem genérica apenas evita que terceiros confirmem cadastros.

```
Prazo sugerido: Baixo
Status: Pendente
```

---

## VERIFICAÇÕES NEGATIVAS (sem achados)

| Verificação | Resultado |
|---|---|
| SDKs de analytics (Firebase Analytics, Amplitude, Mixpanel) | ✅ Nenhum encontrado em package.json |
| SDKs de crash reporting com upload de dados (Sentry, Bugsnag, Crashlytics) | ✅ Nenhum encontrado |
| Acesso à câmera ou galeria de fotos | ✅ Nenhuma permissão ou uso encontrado |
| Acesso à localização GPS | ✅ Nenhuma permissão declarada em app.json |
| Acesso a contatos do dispositivo | ✅ Nenhum |
| Identificadores de dispositivo (IDFA, GAID, IMEI) | ✅ Nenhum acesso encontrado |
| Upload de dados para backend ou cloud | ✅ N/A — app 100% offline |
| Dados sensíveis em logs de erro | ✅ Catch blocks retornam mensagens genéricas, sem log de dados de usuário |
| Compartilhamento de dados com terceiros | ✅ Nenhum — sem integrações externas |
| Coleta de dados sem finalidade legítima | ✅ Apenas dados necessários para autenticação e funcionalidade |

---

## PLANO DE REMEDIAÇÃO

**Prioridade 1 — Médio prazo (antes de publicação nas stores):**

VULN-M6-001 — Adicionar aviso de privacidade na tela `criar-conta.tsx` e criar documento de política de privacidade. Nenhuma mudança de código complexa — apenas texto e link na UI.

VULN-M6-002 — Implementar função `excluirConta()` em `autenticacaoServico.ts` e adicionar opção na UI (tela de perfil/configurações). Requer criação de nova tela, estimativa: 2-3 horas.

**Prioridade 2 — Longo prazo:**

VULN-M6-003 — Considerar pseudonimização do e-mail como identificador interno. Depende da implementação de criptografia do banco (VULN-M9-001).
VULN-M6-004 — Lock automático por inatividade.
VULN-M6-005 — Padronizar mensagem de erro de criação de conta (5 minutos de trabalho).

**Resumo do risco M6:**
```
Estado atual: Médio: 3 | Baixo: 2 (5 total)
Risco dominante: ausência de política de privacidade e direito à exclusão (LGPD)
Proteção positiva: zero SDKs de analytics, zero transmissão de dados a terceiros
```
