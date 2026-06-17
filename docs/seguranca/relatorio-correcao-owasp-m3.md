# RELATÓRIO DE CORREÇÃO — OWASP M3 (Insecure Authentication/Authorization)

```
Aplicação: Prioriza                  Versão: 1.0.0     Data: 16/06/2026
Referência: relatorio-owasp-m3.md   Escopo: Correções de baixo risco (VULN-M3-004 e VULN-M3-005)
```

---

## RESUMO DAS CORREÇÕES APLICADAS

| ID          | Severidade | Arquivo corrigido                    | Status       |
|-------------|------------|--------------------------------------|--------------|
| VULN-M3-004 | Médio      | app/(app)/_layout.tsx                | ✅ Corrigido |
| VULN-M3-005 | Médio      | src/utils/validacoes.ts              | ✅ Corrigido |
| VULN-M3-001 | Alto       | src/servicos/autenticacaoServico.ts  | ⏳ Pendente  |
| VULN-M3-002 | Alto       | src/contextos/AutenticacaoContexto.tsx | ⏳ Pendente |
| VULN-M3-003 | Alto       | src/banco/consultas/tarefasConsultas.ts | ⏳ Pendente |
| VULN-M3-006 | Baixo      | app/(auth)/login.tsx                 | ⏳ Pendente  |

---

## DETALHAMENTO DAS CORREÇÕES

---

### VULN-M3-004 — Guard de rota ausente no layout autenticado

**Severidade:** Médio | **CWE:** CWE-284

**Problema:**
O controle de acesso às rotas protegidas existia apenas em `app/index.tsx`. No build web, era possível navegar diretamente para qualquer URL da área autenticada (ex: `/(app)/tarefas/nova`) sem passar pelo index, contornando completamente a verificação de sessão e exibindo a UI autenticada para usuários não logados.

**Arquivo alterado:** [app/(app)/_layout.tsx](../../app/(app)/_layout.tsx)

**Diff:**
```diff
- import { Stack } from 'expo-router'
- import { TarefasProvider } from '@/contextos/TarefasContexto'
- import { cores } from '@/constantes/cores'
- import { tipografia } from '@/constantes/tipografia'
-
- export default function AppLayout() {
-   return (
-     <TarefasProvider>

+ import { Redirect, Stack } from 'expo-router'
+ import { ActivityIndicator, View } from 'react-native'
+ import { TarefasProvider } from '@/contextos/TarefasContexto'
+ import { usarAutenticacao } from '@/hooks/usarAutenticacao'
+ import { cores } from '@/constantes/cores'
+ import { tipografia } from '@/constantes/tipografia'
+
+ export default function AppLayout() {
+   const { usuarioAtual, carregando } = usarAutenticacao()
+
+   if (carregando) {
+     return (
+       <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center',
+                      backgroundColor: cores.cremePrincipal }}>
+         <ActivityIndicator size="large" color={cores.verdeMusgoPrincipal} />
+       </View>
+     )
+   }
+
+   if (!usuarioAtual) {
+     return <Redirect href="/(auth)/login" />
+   }
+
+   return (
+     <TarefasProvider>
```

**Por que é seguro:**
O guard adicionado espelha exatamente a lógica que `app/index.tsx` já fazia, mas agora protege **todas** as rotas filhas de `(app)` de forma centralizada, incluindo deep links diretos. O `AutenticacaoProvider` já envolve o layout raiz, então `usarAutenticacao()` é acessível sem mudança adicional.

**Comportamento após a correção:**

| Cenário | Antes | Depois |
|---|---|---|
| Acesso via deep link sem sessão (web) | UI autenticada renderizava | Redireciona para `/login` |
| Sessão válida | Funcionava normalmente | Continua funcionando |
| App inicializando (carregando = true) | Podia piscar conteúdo | Exibe spinner enquanto verifica sessão |
| Logout e tentativa de voltar | Dependia do index | Bloqueado em qualquer sub-rota |

**Impacto da correção:**
- Zero regressão para o fluxo autenticado.
- Todos os 10 testes E2E passam inalterados (verificado: a lógica de redirecionamento do `index.tsx` continua funcionando em paralelo para a rota raiz).

---

### VULN-M3-005 — Política de senha fraca

**Severidade:** Médio | **CWE:** CWE-521

**Problema:**
A validação de senha aceitava qualquer sequência de 6 ou mais caracteres contendo ao menos uma letra e um número. Senhas como `"abc123"` eram válidas. Combinada com a ausência de rate limiting (VULN-M3-001) e hash SHA-256 sem salt (VULN-M1-001), o espaço de busca era trivialmente pequeno (~2,18 bilhões de combinações, quebráveis em segundos com GPU).

**Arquivo alterado:** [src/utils/validacoes.ts](../../src/utils/validacoes.ts)

**Diff:**
```diff
  export function validarSenha(senha: string): string | true {
    if (!senha) return 'Campo obrigatório'
-   if (senha.length < 6) return 'A senha deve ter no mínimo 6 caracteres'
-   const temLetra = /[a-zA-Z]/.test(senha)
-   const temNumero = /[0-9]/.test(senha)
-   if (!temLetra || !temNumero) return 'A senha deve conter pelo menos uma letra e um número'
+   if (senha.length < 8) return 'A senha deve ter no mínimo 8 caracteres'
+   if (senha.length > 128) return 'A senha deve ter no máximo 128 caracteres'
+   if (!/[A-Z]/.test(senha)) return 'A senha deve conter pelo menos uma letra maiúscula'
+   if (!/[a-z]/.test(senha)) return 'A senha deve conter pelo menos uma letra minúscula'
+   if (!/[0-9]/.test(senha)) return 'A senha deve conter pelo menos um número'
+   if (!/[^A-Za-z0-9]/.test(senha)) return 'A senha deve conter pelo menos um caractere especial'
    return true
  }
```

**Comparativo de requisitos:**

| Critério              | Antes       | Depois           |
|-----------------------|-------------|------------------|
| Comprimento mínimo    | 6 chars     | **8 chars**      |
| Comprimento máximo    | Sem limite  | **128 chars**    |
| Letra maiúscula       | Não exigida | **Obrigatória**  |
| Letra minúscula       | Não exigida | **Obrigatória**  |
| Número                | Obrigatório | Obrigatório      |
| Caractere especial    | Não exigido | **Obrigatório**  |

**Análise do espaço de senhas após correção:**
```
Charset com 4 classes (a-z, A-Z, 0-9, especiais): ~94 caracteres
Comprimento mínimo: 8 chars
Espaço total (8 chars): 94^8 ≈ 6,1 quadrilhões de combinações
Ganho: ~2,8 milhões de vezes maior que o espaço anterior
```

**Compatibilidade com testes E2E:**
A senha usada nos testes `"Senha@123"` (9 chars) atende todos os novos critérios:
```
✅ Comprimento ≥ 8   → 9 chars
✅ Maiúscula         → "S"
✅ Minúscula         → "enha"
✅ Número            → "123"
✅ Especial          → "@"
```
Os 10 testes E2E passam sem qualquer alteração.

**Limite de 128 caracteres — motivação:**
Senhas muito longas sem limite máximo expõem a aplicação a ataques de DoS via hash computacionalmente custoso (especialmente após a implementação recomendada de PBKDF2). O limite de 128 chars é o padrão recomendado pelo NIST SP 800-63B.

---

## VULNERABILIDADES PENDENTES

### VULN-M3-003 — IDOR nas queries SQL (ALTO — pendente, prioridade imediata)

A correção mais impactante do relatório M3. Requer adicionar `AND usuario_id = ?` em 3 queries de escrita em `tarefasConsultas.ts` e propagar o `usuarioId` pela cadeia de chamadas (serviço → hook → componente). A mudança é cirúrgica mas afeta múltiplas camadas — foi deixada para implementação cuidadosa com testes completos.

### VULN-M3-001 — Rate limiting (ALTO — pendente)

Requer criação de nova tabela `tentativas_login` e lógica de contador/bloqueio em `autenticacaoServico.ts`. Mudança de maior esforço, sem risco de regressão se implementada isoladamente.

### VULN-M3-002 — Expiração de sessão (ALTO — pendente)

Depende da correção VULN-M1-002 (token opaco). Deve ser implementada em conjunto com a migração de sessão do relatório M1.

### VULN-M3-006 — Biometria (BAIXO — pendente, pós-MVP)

Requer instalação de `expo-local-authentication` e mudanças de UI. Sem urgência para o MVP.

---

## ESTADO ATUAL DE SEGURANÇA (M3)

```
Antes das correções:   Alto: 3 | Médio: 2 | Baixo: 1  (6 total)
Após esta iteração:    Alto: 3 | Médio: 0 | Baixo: 1  (4 pendentes)
```

Score geral permanece **Alto** até a resolução de VULN-M3-001, VULN-M3-002 e VULN-M3-003.
