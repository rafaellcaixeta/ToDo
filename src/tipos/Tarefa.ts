export type PrioridadeTipo = 'baixa' | 'media' | 'alta'
export type StatusTipo = 'pendente' | 'concluida'
export type FiltroTipo = 'todas' | 'pendentes' | 'concluidas'
export type RecorrenciaTipo = 'diaria' | 'dias_uteis' | 'semanal' | 'mensal'

export interface Tarefa {
  id: number
  usuarioId: number
  titulo: string
  descricao: string | null
  dataVencimento: string | null
  hora: string | null
  prioridade: PrioridadeTipo
  status: StatusTipo
  recorrencia: RecorrenciaTipo | null
  criadoEm: string
  atualizadoEm: string
}

export interface NovaTarefa {
  titulo: string
  descricao?: string
  dataVencimento?: string
  hora?: string
  prioridade: PrioridadeTipo
  recorrencia?: RecorrenciaTipo
}

export interface TarefaEditada {
  titulo: string
  descricao?: string
  dataVencimento?: string
  hora?: string
  prioridade: PrioridadeTipo
  recorrencia?: RecorrenciaTipo
}
