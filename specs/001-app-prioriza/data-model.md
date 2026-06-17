# Data Model: Prioriza

**Feature**: 001-app-prioriza
**Data**: 2026-06-09

---

## Entidades de Domínio

### Usuario

Representa uma conta local no dispositivo. Um dispositivo pode ter múltiplas contas, mas o app opera com uma sessão ativa por vez.

| Campo | Tipo TypeScript | Tipo SQLite | Regras |
|---|---|---|---|
| id | number | INTEGER PRIMARY KEY AUTOINCREMENT | Gerado pelo banco |
| nome | string | TEXT NOT NULL | Mínimo 2 caracteres |
| email | string | TEXT NOT NULL UNIQUE | Formato válido, único por dispositivo |
| senhaHash | string | TEXT NOT NULL | SHA-256 da senha original |
| criadoEm | string | TEXT NOT NULL | ISO 8601, gerado na inserção |

**Interface TypeScript:**
```typescript
// src/tipos/Usuario.ts
export interface Usuario {
  id: number
  nome: string
  email: string
  senhaHash: string
  criadoEm: string
}

export interface NovoUsuario {
  nome: string
  email: string
  senha: string  // plain text — será transformado em hash antes de persistir
}

export interface UsuarioSessao {
  id: number
  nome: string
  email: string
}
```

---

### Tarefa

Representa uma atividade a ser realizada pelo usuário. Vinculada a um usuário por `usuarioId`.

| Campo | Tipo TypeScript | Tipo SQLite | Regras |
|---|---|---|---|
| id | number | INTEGER PRIMARY KEY AUTOINCREMENT | Gerado pelo banco |
| usuarioId | number | INTEGER NOT NULL | FK → usuarios.id |
| titulo | string | TEXT NOT NULL | Mínimo 1 caractere |
| descricao | string \| null | TEXT | Opcional |
| dataVencimento | string \| null | TEXT | ISO 8601 ou null |
| prioridade | PrioridadeTipo | TEXT NOT NULL | 'baixa' \| 'media' \| 'alta' |
| status | StatusTipo | TEXT NOT NULL | 'pendente' \| 'concluida' |
| criadoEm | string | TEXT NOT NULL | ISO 8601 |
| atualizadoEm | string | TEXT NOT NULL | ISO 8601 |

**Types e Interfaces TypeScript:**
```typescript
// src/tipos/Tarefa.ts
export type PrioridadeTipo = 'baixa' | 'media' | 'alta'
export type StatusTipo = 'pendente' | 'concluida'
export type FiltroTipo = 'todas' | 'pendentes' | 'concluidas'

export interface Tarefa {
  id: number
  usuarioId: number
  titulo: string
  descricao: string | null
  dataVencimento: string | null
  prioridade: PrioridadeTipo
  status: StatusTipo
  criadoEm: string
  atualizadoEm: string
}

export interface NovaTarefa {
  titulo: string
  descricao?: string
  dataVencimento?: string
  prioridade: PrioridadeTipo
}

export interface TarefaEditada {
  titulo: string
  descricao?: string
  dataVencimento?: string
  prioridade: PrioridadeTipo
}
```

---

### Resultado\<T\> (Tipo de Retorno Padrão)

Usado por todos os serviços para encapsular sucesso ou erro sem lançar exceções para a UI.

```typescript
// src/tipos/Resultado.ts
export type Resultado<T> =
  | { sucesso: true; dados: T }
  | { sucesso: false; erro: string }
```

---

## Relacionamentos

```
Usuario (1) ──── (N) Tarefa
  id              usuarioId (FK)
```

Um usuário possui zero ou mais tarefas. Uma tarefa pertence a exatamente um usuário.

---

## Transições de Estado

### Tarefa.status

```
[criação] → pendente → concluida
                ↑           ↓
                └───────────┘
              (pode desfazer a qualquer momento)
```

**Regras de transição:**
- `pendente → concluida`: quando o usuário toca no indicador de status
- `concluida → pendente`: quando o usuário toca no indicador de status de uma tarefa concluída
- Não existe estado "arquivada" ou "deletada suavemente" — exclusão é permanente

### Sessão de Autenticação

```
[app abre] → verificar SecureStore
                 ↓ tem user_id?
            sim → carregar usuário do banco → autenticado
            não → exibir tela de Login → não autenticado
```

---

## Regras de Validação

### Usuario

| Campo | Regra | Mensagem de Erro |
|---|---|---|
| nome | Obrigatório, ≥ 2 caracteres | "O nome é obrigatório" |
| email | Obrigatório, formato válido (regex) | "Informe um e-mail válido" |
| email | Único no banco local | "Este e-mail já está sendo utilizado" |
| senha | Obrigatório, ≥ 6 caracteres | "A senha deve ter no mínimo 6 caracteres" |
| senha | Contém letra E número | "A senha deve conter pelo menos uma letra e um número" |
| confirmarSenha | Igual ao campo senha | "As senhas não coincidem" |

### Tarefa

| Campo | Regra | Mensagem de Erro |
|---|---|---|
| titulo | Obrigatório, ≥ 1 caractere | "O título é obrigatório" |
| prioridade | Um de: 'baixa', 'media', 'alta' | N/A — valor padrão 'media' |
| dataVencimento | Data válida ou null | N/A — campo opcional |

---

## Valores Padrão

| Entidade | Campo | Padrão |
|---|---|---|
| Tarefa | prioridade | `'media'` |
| Tarefa | status | `'pendente'` |
| Tarefa | descricao | `null` |
| Tarefa | dataVencimento | `null` |
