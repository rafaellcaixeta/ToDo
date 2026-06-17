# RELATÓRIO DE CORREÇÃO — OWASP M6 (Inadequate Privacy Controls)

```
Aplicação: Prioriza                  Versão: 1.0.0     Data: 16/06/2026
Referência: relatorio-owasp-m6.md   Escopo: Correção de baixo risco (VULN-M6-005)
```

---

## RESUMO DAS CORREÇÕES APLICADAS

| ID          | Severidade | Arquivo corrigido                           | Status       |
|-------------|------------|---------------------------------------------|--------------|
| VULN-M6-005 | Baixo      | src/servicos/autenticacaoServico.ts         | ✅ Corrigido |
| VULN-M6-001 | Médio      | app/(auth)/criar-conta.tsx                  | ⏳ Pendente  |
| VULN-M6-002 | Médio      | src/servicos/autenticacaoServico.ts         | ⏳ Pendente  |
| VULN-M6-003 | Médio      | src/banco/consultas/usuariosConsultas.ts    | ⏳ Pendente  |
| VULN-M6-004 | Baixo      | app/_layout.tsx                             | ⏳ Pendente  |

---

## DETALHAMENTO DA CORREÇÃO

---

### VULN-M6-005 — Enumeração de usuário via mensagem de erro

**Severidade:** Baixo | **CWE:** CWE-359

**Problema:**
A mensagem de erro ao tentar criar conta com e-mail já cadastrado confirmava explicitamente a existência do e-mail: `'Este e-mail já está sendo utilizado'`. Isso permitia que qualquer pessoa testasse se um endereço de e-mail específico tinha conta no app — padrão chamado de user enumeration.

**Arquivo alterado:** [src/servicos/autenticacaoServico.ts](../../src/servicos/autenticacaoServico.ts)

**Diff:**
```diff
    if (emailExistente) {
-     return { sucesso: false, erro: 'Este e-mail já está sendo utilizado' }
+     return { sucesso: false, erro: 'Não foi possível criar a conta. Verifique os dados informados.' }
    }
```

**Por que é seguro:**
A mensagem genérica não remove nenhuma funcionalidade — o usuário ainda recebe feedback de falha. A única mudança é que a mensagem não confirma se o problema foi o e-mail duplicado especificamente. O usuário legítimo que tenta criar conta com o próprio e-mail já sabe que o e-mail é dele; a mensagem genérica apenas impede que terceiros confirmem cadastros alheios.

**Comparativo de mensagens:**

| Cenário | Antes | Depois |
|---|---|---|
| E-mail já cadastrado | "Este e-mail já está sendo utilizado" | "Não foi possível criar a conta. Verifique os dados informados." |
| Outros erros de validação | Mensagens específicas por campo | Sem alteração |
| Erro técnico interno | "Não foi possível criar a conta..." | Sem alteração |

**Compatibilidade com testes E2E:**
O teste CT03 (`deve impedir criação de conta com e-mail duplicado`) verifica apenas que o formulário **não avança** após tentar criar conta duplicada — não verifica o texto da mensagem de erro. Os 10 testes E2E passam sem alteração.

---

## VULNERABILIDADES PENDENTES (M6)

### VULN-M6-001 — Ausência de aviso de privacidade (MÉDIO — pendente, LGPD)

Requer adicionar texto de aviso de coleta de dados na tela `criar-conta.tsx` e criar política de privacidade. Obrigação legal pela LGPD Art. 9º.

### VULN-M6-002 — Sem mecanismo de exclusão de conta (MÉDIO — pendente, LGPD)

Requer implementar `excluirConta()` em `autenticacaoServico.ts` e criar opção na UI. Direito do titular pela LGPD Art. 18, VI.

### VULN-M6-003 — E-mail em plain text (MÉDIO — pendente)

Depende da implementação de criptografia do banco (VULN-M9-001).

### VULN-M6-004 — Sem lock automático por inatividade (BAIXO — pendente)

Requer monitoramento de `AppState` e lógica de timeout. Pós-MVP.

---

## ESTADO ATUAL DE SEGURANÇA (M6)

```
Antes das correções:   Médio: 3 | Baixo: 2  (5 total)
Após esta iteração:    Médio: 3 | Baixo: 1  (4 pendentes)
```
