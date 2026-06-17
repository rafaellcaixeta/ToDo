# RELATÓRIO DE CORREÇÃO — OWASP M4 (Insufficient Input/Output Validation)

```
Aplicação: Prioriza                  Versão: 1.0.0     Data: 16/06/2026
Referência: relatorio-owasp-m4.md   Escopo: Correções de baixo risco (VULN-M4-003 e VULN-M4-004)
```

---

## RESUMO DAS CORREÇÕES APLICADAS

| ID          | Severidade | Arquivo corrigido                              | Status       |
|-------------|------------|------------------------------------------------|--------------|
| VULN-M4-003 | Baixo      | src/utils/validacoes.ts                        | ✅ Corrigido |
| VULN-M4-004 | Baixo      | app/(app)/(tabs)/historico.tsx                 | ✅ Corrigido |
| VULN-M4-004 | Baixo      | app/(app)/(tabs)/index.tsx (mesmo padrão)      | ✅ Corrigido |
| VULN-M4-001 | Médio      | src/utils/validacoes.ts                        | ⏳ Pendente  |
| VULN-M4-002 | Médio      | app/(app)/tarefas/[id].tsx                     | ⏳ Pendente  |

---

## DETALHAMENTO DAS CORREÇÕES

---

### VULN-M4-003 — Validação de comprimento máximo do e-mail

**Severidade:** Baixo | **CWE:** CWE-20

**Problema:**
A função `validarEmail` não verificava o comprimento máximo do endereço. E-mails com mais de 254 caracteres (limite do RFC 5321) eram aceitos e persistidos no banco, potencialmente causando inconsistências.

**Arquivo alterado:** [src/utils/validacoes.ts](../../src/utils/validacoes.ts)

**Diff:**
```diff
  export function validarEmail(email: string): string | true {
    if (!email.trim()) return 'Campo obrigatório'
+   if (email.length > 254) return 'O e-mail deve ter no máximo 254 caracteres'
    if (!REGEX_EMAIL.test(email)) return 'Informe um e-mail válido'
    return true
  }
```

**Por que é seguro:**
A verificação de comprimento é adicionada antes do regex — ordem que já era a mais eficiente. Não altera nenhum comportamento existente para e-mails válidos (todos têm menos de 254 chars na prática). Os 10 testes E2E usam `rafael@prioriza.test` (19 chars) — nenhum impacto.

---

### VULN-M4-004 — Limite de comprimento nos campos de busca

**Severidade:** Baixo | **CWE:** CWE-20

**Problema:**
Os campos `TextInput` de busca nas telas de lista de tarefas e histórico não tinham `maxLength`, aceitando strings de comprimento arbitrário e recalculando o filtro de tarefas a cada keystroke sem limite.

**Arquivos alterados:**
- [app/(app)/(tabs)/historico.tsx](../../app/(app)/(tabs)/historico.tsx)
- [app/(app)/(tabs)/index.tsx](../../app/(app)/(tabs)/index.tsx)

**Diff (idêntico nos dois arquivos):**
```diff
  <TextInput
    ...
    value={termoBusca}
    onChangeText={...}
+   maxLength={100}
    returnKeyType="search"
    clearButtonMode="while-editing"
  />
```

**Por que é seguro:**
`maxLength` é uma prop nativa do `TextInput` do React Native que simplesmente ignora input além do limite — sem efeito colateral, sem re-render, sem mudança de estado. O valor 100 caracteres é suficiente para qualquer busca real e nunca seria atingido por uso legítimo.

---

## VULNERABILIDADES PENDENTES (M4)

### VULN-M4-001 — Limites de comprimento em campos de formulário (MÉDIO — pendente)

Requer adicionar `maxLength` em `validarNome` (nome de usuário) e `validarTitulo` (título de tarefa), além de criar `validarDescricao`. Também adicionar props `maxLength` nos `TextInput` correspondentes na tela `tarefas/[id].tsx`.

### VULN-M4-002 — Validação de parâmetro de rota (MÉDIO — pendente)

Requer adicionar `Number.isInteger(id) && id > 0` na tela `app/(app)/tarefas/[id].tsx` antes de usar o parâmetro da rota dinâmica.

---

## ESTADO ATUAL DE SEGURANÇA (M4)

```
Antes das correções:   Médio: 2 | Baixo: 2  (4 total)
Após esta iteração:    Médio: 2 | Baixo: 0  (2 pendentes)
```
