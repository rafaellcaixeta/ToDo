import { obterBanco } from './conexao'

export async function inicializarBanco(): Promise<void> {
  const banco = await obterBanco()

  await banco.execAsync(`
    PRAGMA journal_mode = WAL;

    CREATE TABLE IF NOT EXISTS usuarios (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      nome       TEXT    NOT NULL,
      email      TEXT    NOT NULL UNIQUE,
      senha_hash TEXT    NOT NULL,
      criado_em  TEXT    NOT NULL
    );

    CREATE TABLE IF NOT EXISTS tarefas (
      id               INTEGER PRIMARY KEY AUTOINCREMENT,
      usuario_id       INTEGER NOT NULL,
      titulo           TEXT    NOT NULL,
      descricao        TEXT,
      data_vencimento  TEXT,
      prioridade       TEXT    NOT NULL DEFAULT 'media',
      status           TEXT    NOT NULL DEFAULT 'pendente',
      recorrencia      TEXT    DEFAULT NULL,
      criado_em        TEXT    NOT NULL,
      atualizado_em    TEXT    NOT NULL,
      FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE,
      CHECK (prioridade IN ('baixa', 'media', 'alta')),
      CHECK (status IN ('pendente', 'concluida'))
    );

    CREATE INDEX IF NOT EXISTS idx_usuarios_email ON usuarios(email);
    CREATE INDEX IF NOT EXISTS idx_tarefas_usuario_id ON tarefas(usuario_id);
  `)

  // Migrations: adiciona colunas para bancos existentes (ignora se já existe)
  try {
    await banco.execAsync(`ALTER TABLE tarefas ADD COLUMN recorrencia TEXT DEFAULT NULL`)
  } catch {
    // Coluna já existe — seguro ignorar
  }
  try {
    await banco.execAsync(`ALTER TABLE tarefas ADD COLUMN hora TEXT DEFAULT NULL`)
  } catch {
    // Coluna já existe — seguro ignorar
  }
}
