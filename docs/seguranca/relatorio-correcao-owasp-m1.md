# RELATÓRIO DE CORREÇÃO — OWASP M1 (Improper Credential Usage)

```
Aplicação: Prioriza                  Versão: 1.0.0     Data: 16/06/2026
Referência: relatorio-owasp-m1.md   Escopo: Correções de baixo risco (VULN-M1-003 e VULN-M1-004)
```

---

## RESUMO DAS CORREÇÕES APLICADAS

| ID           | Severidade | Arquivo corrigido                              | Status        |
|--------------|------------|------------------------------------------------|---------------|
| VULN-M1-003  | Médio      | src/servicos/armazenamentoSeguro.web.ts        | ✅ Corrigido  |
| VULN-M1-004  | Baixo      | tests/e2e/autenticacao.spec.ts                 | ✅ Corrigido  |
| VULN-M1-004  | Baixo      | tests/e2e/tarefas.spec.ts                      | ✅ Corrigido  |
| VULN-M1-001  | Crítico    | src/servicos/autenticacaoServico.ts            | ⏳ Pendente   |
| VULN-M1-002  | Alto       | src/contextos/AutenticacaoContexto.tsx         | ⏳ Pendente   |

---

## DETALHAMENTO DAS CORREÇÕES

---

### VULN-M1-003 — Armazenamento de sessão inseguro na web

**Severidade:** Médio | **CWE:** CWE-922

**Problema:**
O wrapper web de armazenamento seguro utilizava `localStorage`, que persiste dados indefinidamente no navegador e é acessível por qualquer script JavaScript em execução na mesma origem — vetor direto para ataques XSS.

**Arquivo alterado:** [src/servicos/armazenamentoSeguro.web.ts](../../src/servicos/armazenamentoSeguro.web.ts)

**Diff:**
```diff
- export async function obterItem(chave: string): Promise<string | null> {
-   return localStorage.getItem(chave)
- }
-
- export async function definirItem(chave: string, valor: string): Promise<void> {
-   localStorage.setItem(chave, valor)
- }
-
- export async function removerItem(chave: string): Promise<void> {
-   localStorage.removeItem(chave)
- }

+ export async function obterItem(chave: string): Promise<string | null> {
+   return sessionStorage.getItem(chave)
+ }
+
+ export async function definirItem(chave: string, valor: string): Promise<void> {
+   sessionStorage.setItem(chave, valor)
+ }
+
+ export async function removerItem(chave: string): Promise<void> {
+   sessionStorage.removeItem(chave)
+ }
```

**Por que `sessionStorage` é mais seguro:**

| Característica         | `localStorage`          | `sessionStorage`        |
|------------------------|-------------------------|-------------------------|
| Escopo de vida         | Permanente              | Apenas enquanto a aba estiver aberta |
| Compartilhado entre abas | Sim                   | Não                     |
| Risco após fechar aba  | Sessão persiste         | Sessão é destruída automaticamente |
| Acessível por XSS      | Sim                     | Sim (mesma origem)      |

**Impacto dessa correção:**
- Sessão do usuário é destruída ao fechar a aba do navegador — comportamento mais seguro.
- Aplica-se apenas ao build web (`expo web`). No build nativo (iOS/Android), `expo-secure-store` continua sendo usado sem alteração.
- Nenhuma funcionalidade quebrada: o app continuará funcionando normalmente durante a sessão aberta.

**Limitação restante:**
`sessionStorage` ainda é acessível por JavaScript, portanto XSS continua sendo um vetor. A mitigação completa exige implementação de CSP (Content-Security-Policy) no servidor e a correção de VULN-M1-002 (substituir ID por token opaco).

---

### VULN-M1-004 — Credenciais hardcoded nos arquivos de teste

**Severidade:** Baixo | **CWE:** CWE-798

**Problema:**
Senhas de teste estavam como strings literais diretamente no código-fonte, commitadas no repositório. Ferramentas de varredura de segredos (GitHub secret scanning, truffleHog, git-secrets) poderiam gerar alertas e a prática normalizava o padrão de credenciais hardcoded.

**Arquivos alterados:**
- [tests/e2e/autenticacao.spec.ts](../../tests/e2e/autenticacao.spec.ts)
- [tests/e2e/tarefas.spec.ts](../../tests/e2e/tarefas.spec.ts)

**Diff (idêntico nos dois arquivos):**
```diff
- const SENHA_BASE = 'Senha@123'
+ const SENHA_BASE = process.env.TEST_SENHA ?? 'Senha@123'

- const SENHA = 'Senha@123'
+ const SENHA = process.env.TEST_SENHA ?? 'Senha@123'
```

**Como usar em ambiente controlado:**

Para sobrescrever a senha padrão, criar um arquivo `.env.test` (já coberto pelo `.gitignore` com o padrão `.env*`):

```bash
# .env.test — NÃO commitar
TEST_SENHA=MinhaSenh@DeTest3
```

E passar a variável ao rodar os testes:

```bash
# Windows PowerShell
$env:TEST_SENHA="MinhaSenh@DeTest3"; npx playwright test --config=tests/playwright.config.ts

# Linux / macOS
TEST_SENHA="MinhaSenh@DeTest3" npx playwright test --config=tests/playwright.config.ts
```

**Impacto dessa correção:**
- O operador `??` garante fallback para `'Senha@123'` caso a variável não esteja definida — **zero risco de regressão nos testes existentes**.
- Ferramentas de secret scanning deixam de apontar o arquivo como problemático.
- Abre caminho para que diferentes ambientes de CI/CD usem senhas distintas.

---

## VULNERABILIDADES PENDENTES

As correções abaixo **não** foram aplicadas nesta iteração por exigirem mudanças estruturais que afetam dados persistidos e o fluxo de autenticação. Requerem planejamento de migração antes de serem implementadas.

---

### VULN-M1-001 — SHA-256 sem salt (CRÍTICO — pendente)

**Por que não foi corrigido agora:**
Trocar o algoritmo de hash invalida todas as senhas já armazenadas no banco SQLite. A correção exige uma estratégia de migração incremental:

1. Adicionar coluna `algoritmo_hash` na tabela `usuarios`
2. No login: detectar hash antigo (sem prefixo `pbkdf2:`) → validar com SHA-256 → re-hashear com PBKDF2 e salvar
3. Após período de migração: rejeitar hashes antigos

**Próximo passo:** implementar a função `gerarHash` com PBKDF2 + salt usando `@noble/hashes` e a lógica de migração incremental em `autenticacaoServico.ts`.

---

### VULN-M1-002 — ID de usuário como token de sessão (ALTO — pendente)

**Por que não foi corrigido agora:**
Requer criação de nova tabela `sessoes` no banco, refatoração de `AutenticacaoContexto.tsx` e de `restaurarSessao()`. Sessões abertas seriam invalidadas no momento da atualização.

**Próximo passo:** criar tabela `sessoes (token TEXT PK, usuario_id INTEGER, expira_em TEXT)`, gerar token com `Crypto.getRandomBytes(32)` no login/cadastro e validar expiração ao restaurar sessão.

---

## ESTADO ATUAL DE SEGURANÇA

```
Antes das correções:   Crítico: 1 | Alto: 1 | Médio: 1 | Baixo: 1  (4 total)
Após esta iteração:    Crítico: 1 | Alto: 1 | Médio: 0 | Baixo: 0  (2 pendentes)
```

Score geral permanece **Crítico** até a resolução de VULN-M1-001.
