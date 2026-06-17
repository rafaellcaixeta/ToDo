import { obterBanco } from '../conexao'
import type { Tarefa, PrioridadeTipo, StatusTipo, RecorrenciaTipo } from '@/tipos/Tarefa'

interface TarefaBanco {
  id: number
  usuario_id: number
  titulo: string
  descricao: string | null
  data_vencimento: string | null
  hora: string | null
  prioridade: string
  status: string
  recorrencia: string | null
  criado_em: string
  atualizado_em: string
}

function mapearTarefa(row: TarefaBanco): Tarefa {
  return {
    id: row.id,
    usuarioId: row.usuario_id,
    titulo: row.titulo,
    descricao: row.descricao,
    dataVencimento: row.data_vencimento,
    hora: row.hora ?? null,
    prioridade: row.prioridade as PrioridadeTipo,
    status: row.status as StatusTipo,
    recorrencia: (row.recorrencia as RecorrenciaTipo) ?? null,
    criadoEm: row.criado_em,
    atualizadoEm: row.atualizado_em,
  }
}

export async function inserirTarefa(
  usuarioId: number,
  titulo: string,
  descricao: string | null,
  dataVencimento: string | null,
  hora: string | null,
  prioridade: PrioridadeTipo,
  recorrencia: string | null,
  agora: string
): Promise<number> {
  const banco = await obterBanco()
  const resultado = await banco.runAsync(
    `INSERT INTO tarefas (usuario_id, titulo, descricao, data_vencimento, hora, prioridade, status, recorrencia, criado_em, atualizado_em)
     VALUES (?, ?, ?, ?, ?, ?, 'pendente', ?, ?, ?)`,
    [usuarioId, titulo, descricao, dataVencimento, hora, prioridade, recorrencia, agora, agora]
  )
  return resultado.lastInsertRowId
}

export async function buscarPorUsuario(usuarioId: number): Promise<Tarefa[]> {
  const banco = await obterBanco()
  const rows = await banco.getAllAsync<TarefaBanco>(
    'SELECT * FROM tarefas WHERE usuario_id = ? ORDER BY criado_em DESC',
    [usuarioId]
  )
  return rows.map(mapearTarefa)
}

export async function buscarPorTitulo(usuarioId: number, termo: string): Promise<Tarefa[]> {
  const banco = await obterBanco()
  const rows = await banco.getAllAsync<TarefaBanco>(
    'SELECT * FROM tarefas WHERE usuario_id = ? AND titulo LIKE ? ORDER BY criado_em DESC',
    [usuarioId, `%${termo}%`]
  )
  return rows.map(mapearTarefa)
}

export async function buscarPorId(id: number): Promise<Tarefa | null> {
  const banco = await obterBanco()
  const row = await banco.getFirstAsync<TarefaBanco>(
    'SELECT * FROM tarefas WHERE id = ? LIMIT 1',
    [id]
  )
  return row ? mapearTarefa(row) : null
}

export async function atualizarTarefa(
  id: number,
  titulo: string,
  descricao: string | null,
  dataVencimento: string | null,
  hora: string | null,
  prioridade: PrioridadeTipo,
  recorrencia: string | null,
  atualizadoEm: string
): Promise<void> {
  const banco = await obterBanco()
  await banco.runAsync(
    `UPDATE tarefas SET titulo = ?, descricao = ?, data_vencimento = ?, hora = ?, prioridade = ?, recorrencia = ?, atualizado_em = ?
     WHERE id = ?`,
    [titulo, descricao, dataVencimento, hora, prioridade, recorrencia, atualizadoEm, id]
  )
}

export async function excluirTarefa(id: number): Promise<void> {
  const banco = await obterBanco()
  await banco.runAsync('DELETE FROM tarefas WHERE id = ?', [id])
}

export async function alternarStatusTarefa(
  id: number,
  novoStatus: StatusTipo,
  atualizadoEm: string
): Promise<void> {
  const banco = await obterBanco()
  await banco.runAsync(
    'UPDATE tarefas SET status = ?, atualizado_em = ? WHERE id = ?',
    [novoStatus, atualizadoEm, id]
  )
}
