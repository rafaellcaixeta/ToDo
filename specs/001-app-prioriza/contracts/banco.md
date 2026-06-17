# Contratos de Banco de Dados: Schema SQLite

**Feature**: 001-app-prioriza
**Data**: 2026-06-09

---

## DDL — Schema Completo

```sql
-- Tabela de usuários
CREATE TABLE IF NOT EXISTS usuarios (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  nome         TEXT    NOT NULL,
  email        TEXT    NOT NULL UNIQUE,
  senha_hash   TEXT    NOT NULL,
  criado_em    TEXT    NOT NULL
);

-- Tabela de tarefas
CREATE TABLE IF NOT EXISTS tarefas (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  usuario_id      INTEGER NOT NULL,
  titulo          TEXT    NOT NULL,
  descricao       TEXT,
  data_vencimento TEXT,
  prioridade      TEXT    NOT NULL DEFAULT 'media',
  status          TEXT    NOT NULL DEFAULT 'pendente',
  criado_em       TEXT    NOT NULL,
  atualizado_em   TEXT    NOT NULL,
  FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE,
  CHECK (prioridade IN ('baixa', 'media', 'alta')),
  CHECK (status IN ('pendente', 'concluida'))
);

-- Índice para busca por e-mail (autenticação)
CREATE INDEX IF NOT EXISTS idx_usuarios_email ON usuarios(email);

-- Índice para listagem de tarefas por usuário
CREATE INDEX IF NOT EXISTS idx_tarefas_usuario_id ON tarefas(usuario_id);
```

---

## Mapeamento: Banco ↔ TypeScript

| Coluna SQLite | Campo TypeScript | Transformação |
|---|---|---|
| `id` | `id` | Nenhuma |
| `nome` | `nome` | Nenhuma |
| `email` | `email` | Nenhuma |
| `senha_hash` | `senhaHash` | snake_case → camelCase |
| `criado_em` | `criadoEm` | snake_case → camelCase |
| `usuario_id` | `usuarioId` | snake_case → camelCase |
| `titulo` | `titulo` | Nenhuma |
| `descricao` | `descricao` | `null` quando ausente |
| `data_vencimento` | `dataVencimento` | `null` quando ausente |
| `prioridade` | `prioridade` | Cast para `PrioridadeTipo` |
| `status` | `status` | Cast para `StatusTipo` |
| `atualizado_em` | `atualizadoEm` | snake_case → camelCase |

---

## Queries Principais

### Usuários

```sql
-- Inserir usuário
INSERT INTO usuarios (nome, email, senha_hash, criado_em)
VALUES (?, ?, ?, ?);

-- Buscar por e-mail (login + verificar duplicidade)
SELECT * FROM usuarios WHERE email = ? LIMIT 1;
```

### Tarefas

```sql
-- Inserir tarefa
INSERT INTO tarefas (usuario_id, titulo, descricao, data_vencimento, prioridade, status, criado_em, atualizado_em)
VALUES (?, ?, ?, ?, ?, 'pendente', ?, ?);

-- Listar todas as tarefas do usuário (mais recente primeiro)
SELECT * FROM tarefas WHERE usuario_id = ? ORDER BY criado_em DESC;

-- Buscar por título (case-insensitive)
SELECT * FROM tarefas WHERE usuario_id = ? AND titulo LIKE ? ORDER BY criado_em DESC;
-- Parâmetro: '%' || termo || '%'

-- Atualizar tarefa
UPDATE tarefas SET titulo = ?, descricao = ?, data_vencimento = ?, prioridade = ?, atualizado_em = ?
WHERE id = ? AND usuario_id = ?;

-- Alternar status
UPDATE tarefas SET status = ?, atualizado_em = ? WHERE id = ?;

-- Excluir tarefa
DELETE FROM tarefas WHERE id = ? AND usuario_id = ?;
```

---

## Inicialização

O banco é criado na primeira execução e reutilizado nas subsequentes via `openDatabaseAsync`. O schema é criado com `CREATE TABLE IF NOT EXISTS`, portanto a inicialização é idempotente — pode ser chamada com segurança a cada abertura do app.

**Arquivo de inicialização**: `src/banco/schema.ts`
**Arquivo de conexão (singleton)**: `src/banco/conexao.ts`
