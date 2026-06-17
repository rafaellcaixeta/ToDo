# Prioriza — Constituição do Projeto

## I. Stack e Versões (NÃO NEGOCIÁVEIS)

### Plataforma e Runtime
- **React Native** via **Expo Managed Workflow** — nenhuma ejeção permitida
- **Expo SDK** — versão mais recente estável no momento da inicialização
- Exclusivamente **Mobile** (iOS + Android) — nenhuma adaptação web será feita
- Ambiente de execução: **Expo Go** durante desenvolvimento, **EAS Build** para distribuição

### Dependências Obrigatórias

| Pacote | Finalidade | Alternativa proibida |
|---|---|---|
| `expo-router` | Navegação (file-based) | React Navigation standalone |
| `expo-sqlite` | Persistência local relacional | AsyncStorage para dados relacionais |
| `expo-crypto` | Hash de senhas | Texto puro, MD5, SHA1 |
| `expo-font` + `@expo-google-fonts/inter` | Tipografia | Fontes do sistema |
| `react-hook-form` | Gerenciamento de formulários | Controlled inputs manuais com useState por campo |
| `dayjs` | Manipulação de datas | `moment`, `date-fns`, `new Date()` diretamente em UI |

### Dependências Proibidas
- `expo-notifications` — fora de escopo, não instalar
- `firebase`, `supabase`, `axios`, `fetch` para endpoints externos — sem backend neste projeto
- `redux`, `mobx`, `jotai`, `recoil` — Context API é suficiente para o escopo
- `styled-components`, `nativewind`, `tamagui` — StyleSheet nativo obrigatório

---

## II. Estrutura de Pastas

Toda adição de arquivo deve respeitar rigorosamente esta estrutura. Nenhum arquivo de lógica vai na raiz do projeto.

```
/
├── app/                        → Expo Router: telas e layouts (APENAS navegação e composição)
│   ├── _layout.tsx             → Layout raiz (providers globais)
│   ├── index.tsx               → Redirect para (auth) ou (app)
│   ├── (auth)/
│   │   ├── _layout.tsx
│   │   ├── login.tsx           → Tela de Login
│   │   └── criar-conta.tsx     → Tela de Criar Conta
│   └── (app)/
│       ├── _layout.tsx
│       ├── tarefas/
│       │   ├── index.tsx       → Lista de Tarefas
│       │   └── [id].tsx        → Criar / Editar Tarefa
│
├── src/
│   ├── componentes/            → Componentes reutilizáveis (UI pura, sem lógica de negócio)
│   │   ├── botoes/
│   │   ├── formularios/
│   │   ├── tarefas/
│   │   └── comuns/
│   ├── contextos/              → Context API + Providers
│   │   ├── AutenticacaoContexto.tsx
│   │   └── TarefasContexto.tsx
│   ├── hooks/                  → Custom hooks (prefixo `usar`)
│   │   ├── usarAutenticacao.ts
│   │   └── usarTarefas.ts
│   ├── servicos/               → Lógica de negócio (casos de uso)
│   │   ├── autenticacaoServico.ts
│   │   └── tarefasServico.ts
│   ├── banco/                  → Configuração SQLite, schema, migrations, queries
│   │   ├── conexao.ts
│   │   ├── schema.ts
│   │   └── consultas/
│   │       ├── usuariosConsultas.ts
│   │       └── tarefasConsultas.ts
│   ├── constantes/             → Cores, tipografia, tamanhos (NUNCA hardcoded nas telas)
│   │   ├── cores.ts
│   │   ├── tipografia.ts
│   │   └── espacamentos.ts
│   ├── tipos/                  → TypeScript interfaces e types
│   │   ├── Usuario.ts
│   │   └── Tarefa.ts
│   └── utils/                  → Funções auxiliares puras (sem efeitos colaterais)
│       ├── validacoes.ts
│       └── formatadores.ts
│
├── assets/                     → Imagens, ícones, fontes estáticas
│   ├── images/
│   └── fonts/
│
├── app.json                    → Configuração do Expo
└── tsconfig.json
```

### Regras de Estrutura
- **Telas** (`app/`) nunca contêm lógica de negócio — apenas composição de componentes e chamada de hooks
- **Componentes** (`src/componentes/`) são stateless sempre que possível
- **Serviços** (`src/servicos/`) nunca importam de `app/` ou `src/componentes/`
- **Banco** (`src/banco/`) é a única camada que toca o SQLite — nenhum outro arquivo importa `expo-sqlite` diretamente

---

## III. Padrões de Código

### Nomenclatura

| Elemento | Convenção | Idioma | Exemplo |
|---|---|---|---|
| Componentes React | PascalCase | Português | `CardTarefa`, `BotaoPrimario` |
| Interfaces / Types | PascalCase | Português | `Tarefa`, `Usuario`, `PrioridadeTipo` |
| Funções e variáveis | camelCase | Português | `buscarTarefas`, `tarefaAtual` |
| Custom hooks | camelCase, prefixo `usar` | Português | `usarAutenticacao`, `usarTarefas` |
| Constantes globais | SCREAMING_SNAKE_CASE | Português | `COR_VERDE_MUSGO`, `TAMANHO_FONTE_TITULO` |
| Arquivos de componente | PascalCase | Português | `CardTarefa.tsx` |
| Arquivos de hook/serviço | camelCase | Português | `usarTarefas.ts` |
| Arquivos de constante/util | camelCase | Português | `validacoes.ts`, `cores.ts` |
| Pastas | kebab-case | Português | `criar-conta/`, `tarefas/` |

### Imports e Exports

```typescript
// CORRETO — named export em componentes
export function CardTarefa({ tarefa }: CardTarefaProps) { ... }

// CORRETO — default export APENAS em telas (exigido pelo Expo Router)
export default function TelaLogin() { ... }

// CORRETO — barrel exports em pastas de componentes
// src/componentes/index.ts
export { CardTarefa } from './tarefas/CardTarefa'
export { BotaoPrimario } from './botoes/BotaoPrimario'

// PROIBIDO — default export em componentes reutilizáveis
export default function CardTarefa() { ... } // ❌
```

### Tipagem TypeScript
- `strict: true` obrigatório no `tsconfig.json`
- Proibido usar `any` — usar `unknown` com narrowing quando necessário
- Interfaces para objetos de domínio (`Tarefa`, `Usuario`)
- `type` para unions, intersections e aliases simples (`PrioridadeTipo = 'baixa' | 'media' | 'alta'`)
- Props de componentes sempre tipadas com interface nomeada (`NomeComponenteProps`)

### Estilização
- StyleSheet criado **fora** do componente, como constante no final do arquivo
- Valores de cor, fonte e espaçamento **sempre** importados de `src/constantes/`
- Proibido hardcodar `#5C7A4E`, `16`, `Inter` diretamente em StyleSheet

```typescript
// CORRETO
import { cores } from '@/constantes/cores'
const estilos = StyleSheet.create({
  container: { backgroundColor: cores.cremePrincipal }
})

// PROIBIDO
const estilos = StyleSheet.create({
  container: { backgroundColor: '#F5F0E4' } // ❌
})
```

---

## IV. Padrões Arquiteturais

### Clean Code
- Funções com **uma única responsabilidade** — se precisar de `e` no nome, dividir em duas
- Máximo **20 linhas** por função (exceto componentes de tela)
- Sem números mágicos — toda constante com nome semântico
- Sem comentários que explicam **o quê** — o código deve ser autoexplicativo; comentários apenas para **por quê**

### SOLID Aplicado ao Contexto React Native

| Princípio | Aplicação no Projeto |
|---|---|
| **S** — Responsabilidade Única | Cada serviço cuida de um domínio (`autenticacaoServico`, `tarefasServico`). Cada componente renderiza uma coisa. |
| **O** — Aberto/Fechado | Componentes extensíveis via props, não via modificação interna |
| **L** — Substituição de Liskov | Componentes aceitam props compatíveis com o tipo base sem quebrar |
| **I** — Segregação de Interface | Interfaces pequenas e focadas — `TarefaBase` separado de `TarefaComId` |
| **D** — Inversão de Dependência | Telas dependem de hooks/contextos, não de serviços diretamente. Serviços dependem de abstrações do banco, não de `expo-sqlite` diretamente. |

### Separação de Camadas (obrigatória)

```
Tela → Hook → Contexto → Serviço → Banco (consultas) → SQLite
```

- Tela nunca chama o banco diretamente
- Serviço nunca importa componentes
- Banco nunca conhece regra de negócio

---

## V. Tratamento de Erros

### Formato Padrão de Erro

Todos os serviços retornam um tipo padronizado — nunca lançam exceções para a UI:

```typescript
// src/tipos/Resultado.ts
export type Resultado<T> =
  | { sucesso: true; dados: T }
  | { sucesso: false; erro: string }
```

### Uso nos Serviços

```typescript
// CORRETO
export async function criarTarefa(dados: NovaTarefa): Promise<Resultado<Tarefa>> {
  try {
    const tarefa = await tarefasConsultas.inserir(dados)
    return { sucesso: true, dados: tarefa }
  } catch {
    return { sucesso: false, erro: 'Não foi possível criar a tarefa.' }
  }
}
```

### Uso nos Hooks

```typescript
// CORRETO — hook trata o resultado e expõe estado limpo para a UI
const resultado = await criarTarefa(dados)
if (!resultado.sucesso) {
  definirErro(resultado.erro)
  return
}
```

### Mensagens de Erro ao Usuário
- Sempre em português, tom neutro e descritivo
- Nunca expor stack trace, ID de banco ou mensagem técnica
- Erros de validação de formulário inline no campo — não em toast
- Erros de operação (banco, inesperado) em componente de alerta visível

---

## VI. Regras que o Agente NUNCA Deve Violar

1. **Nunca instalar `expo-notifications`** — fora de escopo por decisão explícita do projeto
2. **Nunca armazenar senha em texto puro** — sempre usar `expo-crypto` para hash antes de persistir
3. **Nunca fazer chamadas HTTP externas** — o app é 100% offline, sem backend
4. **Nunca usar `AsyncStorage` para dados relacionais** — toda persistência relacional vai para `expo-sqlite`
5. **Nunca usar `any` em TypeScript** — viola `strict: true` e mascara bugs
6. **Nunca hardcodar valores visuais** — cor, fonte e espaçamento sempre vindos de `src/constantes/`
7. **Nunca colocar lógica de negócio em telas** — telas são composição; lógica fica em hooks e serviços
8. **Nunca ejetar o projeto Expo** — Managed Workflow é obrigatório para rodar no Expo Go
9. **Nunca criar arquivo fora da estrutura de pastas definida** sem justificativa explícita
10. **Nunca nomear variável, função ou componente em inglês** — idioma de código é português (exceto palavras-chave da linguagem e nomes de libs)

---

## Governança

Esta constituição tem precedência sobre qualquer outra prática de desenvolvimento. Toda implementação — seja de feature, correção ou refatoração — deve estar em conformidade com os princípios aqui definidos antes de ser considerada completa.

Emendas exigem: documentação da mudança, justificativa técnica e atualização deste arquivo.

**Versão**: 1.0.0 | **Ratificada**: 2026-06-08 | **Última Alteração**: 2026-06-08
