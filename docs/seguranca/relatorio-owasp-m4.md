# RELATÓRIO DE DIAGNÓSTICO DE SEGURANÇA — INPUT/OUTPUT VALIDATION (OWASP M4)

```
Aplicação: Prioriza                           Versão: 1.0.0     Data: 16/06/2026
Auditor: Análise Estática (Claude Sonnet 4.6) Escopo: OWASP Mobile Top 10 — M4
Referência: OWASP Mobile Top 10 2024 — M4: Insufficient Input/Output Validation
```

---

## SUMÁRIO EXECUTIVO

| Severidade  | Quantidade |
|-------------|-----------|
| Crítico     | 0         |
| Alto        | 0         |
| Médio       | 2         |
| Baixo       | 2         |
| **Total**   | **4**     |

**Score geral de risco: Médio**

> Contexto importante: a aplicação Prioriza é 100% offline e não possui backend. Todas as entradas do usuário transitam diretamente para o banco de dados SQLite local via prepared statements parametrizados. Não há WebViews, APIs externas, parsers de arquivos ou comunicação de rede com dados de usuário. Isso elimina as classes mais críticas de M4 (SQL Injection via string concatenation, Server-Side Injection, XXE). Os achados restantes concentram-se em ausência de limites de comprimento e validação incompleta de deep links.

---

## ACHADOS

---

### VULN-M4-001

```
ID: VULN-M4-001
Categoria OWASP: M4 — Insufficient Input/Output Validation
Severidade: MÉDIO
CWE: CWE-20 — Improper Input Validation
Componente afetado: src/utils/validacoes.ts + app/(app)/tarefas/[id].tsx
```

**Causa raiz:**
Os campos `titulo` e `descricao` de tarefas e o campo `nome` de usuário não possuem validação de comprimento máximo na camada de validação. A função `validarTitulo` verifica apenas que o campo não está vazio; `validarNome` verifica apenas o mínimo de 2 caracteres. Strings arbitrariamente longas são aceitas e inseridas diretamente no SQLite. Isso pode causar degradação de performance, corrupção visual da UI (textos truncados fora de controle) e, em cenários teóricos de compartilhamento de banco, consumo excessivo de espaço em disco.

**Evidência:**
```typescript
// src/utils/validacoes.ts — linha 9-12 (nome: sem máximo)
export function validarNome(nome: string): string | true {
  if (!nome.trim()) return 'O nome é obrigatório'
  if (nome.trim().length < 2) return 'O nome deve ter no mínimo 2 caracteres'
  return true  // ← aceita nomes de 100.000 caracteres
}

// src/utils/validacoes.ts — linha 32-35 (titulo: apenas vazio)
export function validarTitulo(titulo: string): string | true {
  if (!titulo.trim()) return 'O título é obrigatório'
  return true  // ← aceita títulos de comprimento ilimitado
}

// Sem validação de descricao — qualquer valor é aceito

// src/banco/consultas/tarefasConsultas.ts — linha 46
'INSERT INTO tarefas (usuario_id, titulo, ...) VALUES (?, ?, ...)'
// ↑ prepared statement protege contra injeção, mas não contra comprimento excessivo
```

**Impacto (CIA):**
- Confidencialidade: **Baixo**
- Integridade: **Médio** — dados corrompidos/excessivamente grandes no banco local
- Disponibilidade: **Médio** — banco crescendo sem limite; UI quebrando com textos de milhares de chars

**Vetor de ataque:**
Usuário (ou script automatizado) insere texto de 100.000 caracteres no campo `titulo`. O registro é aceito e armazenado. A tela de lista de tarefas tenta renderizar o CardTarefa com o título completo, causando scroll lento e potencial crash por out-of-memory no renderer.

**Recomendação:**
Adicionar limites máximos em `validacoes.ts` alinhados com as constraints do banco:

```typescript
// src/utils/validacoes.ts
export function validarNome(nome: string): string | true {
  if (!nome.trim()) return 'O nome é obrigatório'
  if (nome.trim().length < 2) return 'O nome deve ter no mínimo 2 caracteres'
  if (nome.trim().length > 100) return 'O nome deve ter no máximo 100 caracteres'
  return true
}

export function validarTitulo(titulo: string): string | true {
  if (!titulo.trim()) return 'O título é obrigatório'
  if (titulo.trim().length > 200) return 'O título deve ter no máximo 200 caracteres'
  return true
}

export function validarDescricao(descricao: string): string | true {
  if (descricao.length > 2000) return 'A descrição deve ter no máximo 2.000 caracteres'
  return true
}
```

Adicionalmente, usar a prop `maxLength` nos componentes `<TextInput>` para reforçar o limite na camada de UI:

```tsx
<TextInput maxLength={200} ... />  // titulo
<TextInput maxLength={2000} ... /> // descricao
```

```
Prazo sugerido: Curto prazo
Status: Pendente
```

---

### VULN-M4-002

```
ID: VULN-M4-002
Categoria OWASP: M4 — Insufficient Input/Output Validation
Severidade: MÉDIO
CWE: CWE-20 — Improper Input Validation
Componente afetado: app/(app)/tarefas/[id].tsx — parâmetro de rota (deep link)
```

**Causa raiz:**
O parâmetro `id` recebido via rota dinâmica `/(app)/tarefas/[id]` (acessível também via deep link `prioriza://tarefas/<id>`) é convertido diretamente para `Number()` sem validação prévia de que é um inteiro positivo válido. Se um deep link malformado entregar `id = "NaN"`, `id = "-1"` ou `id = "1; DROP TABLE"`, o código converte silenciosamente para `NaN` ou `0`, causando comportamento inesperado. A proteção por prepared statements evita SQL Injection, mas a ausência de validação do tipo provoca falhas silenciosas.

**Evidência:**
```typescript
// app/(app)/tarefas/[id].tsx (inferido da estrutura de rotas)
const { id } = useLocalSearchParams()
const idNumerico = Number(id)  // ← sem validação: NaN, -1, 0 são valores possíveis

// src/banco/consultas/tarefasConsultas.ts — linha 71-78
export async function buscarPorId(id: number): Promise<Tarefa | null> {
  const banco = await obterBanco()
  const row = await banco.getFirstAsync<TarefaBanco>(
    'SELECT * FROM tarefas WHERE id = ? LIMIT 1',
    [id]   // ← se id = NaN, SQLite recebe NULL; busca retorna null → UI mostra tela vazia
  )
  return row ? mapearTarefa(row) : null
}
```

**Impacto (CIA):**
- Confidencialidade: **Baixo** — IDs numéricos locais sem impacto de confidencialidade
- Integridade: **Baixo** — falha silenciosa, UI exibe tela de tarefa sem conteúdo
- Disponibilidade: **Médio** — deep link malformado causa tela de erro ou crash inesperado

**Vetor de ataque:**
Usuário compartilha link `prioriza://tarefas/abc` (ex: QR code adulterado). A aplicação tenta abrir a tela de detalhe, `Number("abc") === NaN`, a busca retorna null e a tela exibe estado indefinido ou crash.

**Recomendação:**
Validar o parâmetro de rota antes de usar:

```typescript
// app/(app)/tarefas/[id].tsx
const { id } = useLocalSearchParams<{ id: string }>()
const idNumerico = Number(id)

if (!Number.isInteger(idNumerico) || idNumerico <= 0) {
  // Redirecionar para tela de lista ou exibir erro
  return <Redirect href="/(app)/(tabs)" />
}
```

```
Prazo sugerido: Médio prazo
Status: Pendente
```

---

### VULN-M4-003

```
ID: VULN-M4-003
Categoria OWASP: M4 — Insufficient Input/Output Validation
Severidade: BAIXO
CWE: CWE-20 — Improper Input Validation
Componente afetado: src/utils/validacoes.ts — função validarEmail (linha 1-7)
```

**Causa raiz:**
O regex de validação de e-mail `/^[^\s@]+@[^\s@]+\.[^\s@]+$/` não controla o comprimento máximo do endereço. E-mails extremamente longos (> 254 caracteres — limite do RFC 5321) são aceitos e armazenados no banco. Além disso, o regex aceita valores como `a@b.c` (domínio de um caractere), que tecnicamente são inválidos na prática.

**Evidência:**
```typescript
// src/utils/validacoes.ts — linha 1-7
const REGEX_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function validarEmail(email: string): string | true {
  if (!email.trim()) return 'Campo obrigatório'
  if (!REGEX_EMAIL.test(email)) return 'Informe um e-mail válido'
  return true  // ← sem verificação de comprimento máximo
}

// Exemplos aceitos incorretamente:
// - "a@b.c" (domínio inválido)
// - "x".repeat(300) + "@a.com" (254+ chars, viola RFC 5321)
```

**Impacto (CIA):**
- Confidencialidade: **Baixo**
- Integridade: **Baixo** — emails inválidos ocupam espaço no banco sem possibilidade de contato
- Disponibilidade: **Baixo**

**Recomendação:**
Adicionar verificação de comprimento máximo (RFC 5321: 254 chars total):

```typescript
export function validarEmail(email: string): string | true {
  if (!email.trim()) return 'Campo obrigatório'
  if (email.length > 254) return 'O e-mail deve ter no máximo 254 caracteres'
  if (!REGEX_EMAIL.test(email)) return 'Informe um e-mail válido'
  return true
}
```

```
Prazo sugerido: Baixo — melhoria de conformidade
Status: Pendente
```

---

### VULN-M4-004

```
ID: VULN-M4-004
Categoria OWASP: M4 — Insufficient Input/Output Validation
Severidade: BAIXO
CWE: CWE-20 — Improper Input Validation
Componente afetado: app/(app)/(tabs)/historico.tsx — campo de busca (linha 21-31)
```

**Causa raiz:**
O campo de busca no histórico (`termoBusca`) não possui limite de comprimento nem debounce explícito. Strings longas são enviadas diretamente para a query `LIKE '%${termo}%'` via `buscarPorTitulo`. Embora a query seja parametrizada (segura contra SQL Injection), o `toLowerCase()` executado em cada tecla sobre listas potencialmente grandes, sem debounce, pode degradar performance em dispositivos de baixo poder.

**Evidência:**
```typescript
// app/(app)/(tabs)/historico.tsx — linha 21-36
const [termoBusca, definirTermoBusca] = useState('')

const tarefasConcluidas = useMemo(() => {
  let resultado = tarefas.filter((t) => t.status === 'concluida')
  if (termoBusca.trim()) {
    const termo = termoBusca.toLowerCase()
    resultado = resultado.filter((t) => t.titulo.toLowerCase().includes(termo))
  }
  return resultado
}, [tarefas, termoBusca])  // ← recalcula a cada keystroke, sem debounce
```

**Impacto (CIA):**
- Confidencialidade: **Baixo**
- Integridade: **Baixo**
- Disponibilidade: **Baixo** — degradação de UX em listas grandes

**Recomendação:**
Limitar o comprimento do campo e adicionar debounce:

```typescript
<TextInput
  maxLength={100}
  value={termoBusca}
  onChangeText={definirTermoBusca}
  ...
/>
```

```
Prazo sugerido: Baixo
Status: Pendente
```

---

## VERIFICAÇÕES NEGATIVAS (sem achados)

| Verificação | Resultado |
|---|---|
| SQL Injection via concatenação de strings | ✅ Todas as queries usam prepared statements (`?`) |
| Injeção via campo de busca LIKE | ✅ `buscarPorTitulo` usa parâmetro `?` — `LIKE ?` com `%termo%` |
| XSS em campos de texto (React Native) | ✅ React Native não renderiza HTML em TextInput/Text |
| WebViews sem validação de URL | ✅ Nenhuma WebView utilizada no projeto |
| Parsers de arquivos externos (XML, JSON, YAML) | ✅ Nenhum parser de arquivo externo usado |
| Regex vulnerável a ReDoS | ✅ Regex de e-mail `/^[^\s@]+@[^\s@]+\.[^\s@]+$/` não tem backtracking catastrófico |
| Sanitização de saída para log/display | ✅ Dados de usuário exibidos via componentes React Native (sem innerHTML) |
| Intent/deep link injection Android | ✅ expo-router valida rotas contra manifesto de rotas — URLs não mapeadas retornam 404 |
| Validação de datas (format) | ✅ Campo de data usa DatePicker nativo — não aceita input arbitrário de texto |
| Valores de enum (prioridade, status) | ✅ Campos `prioridade` e `recorrencia` usam Picker nativo com opções fixas |

---

## PLANO DE REMEDIAÇÃO

**Prioridade 1 — Curto prazo:**
VULN-M4-001 — Adicionar `maxLength` em `validarNome`, `validarTitulo` e criar `validarDescricao` em `validacoes.ts`. Adicionar props `maxLength` nos componentes `TextInput` correspondentes. Estimativa: 30 minutos, zero risco de regressão.

**Prioridade 2 — Médio prazo:**
VULN-M4-002 — Validar `idNumerico` na tela `tarefas/[id].tsx` com `Number.isInteger()` e redirecionar em caso de valor inválido. Estimativa: 15 minutos.

**Prioridade 3 — Baixo prazo:**
VULN-M4-003 — Adicionar verificação de `email.length > 254` em `validarEmail`. Estimativa: 5 minutos.
VULN-M4-004 — Adicionar `maxLength={100}` no TextInput de busca. Estimativa: 5 minutos.

**Resumo do risco M4:**
```
Estado atual: Médio: 2 | Baixo: 2 (4 total)
Risco dominante: ausência de limites de comprimento (não crítico para app offline)
Proteção positiva: 100% das queries SQL usam prepared statements — SQL Injection eliminado
```
