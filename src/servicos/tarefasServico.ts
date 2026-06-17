import dayjs from 'dayjs'
import * as tarefasConsultas from '@/banco/consultas/tarefasConsultas'
import type { Tarefa, NovaTarefa, TarefaEditada, StatusTipo, RecorrenciaTipo } from '@/tipos/Tarefa'
import type { Resultado } from '@/tipos/Resultado'

function agora(): string {
  return new Date().toISOString()
}

function calcularProximaData(dataAtual: string | null, recorrencia: RecorrenciaTipo): string {
  const base = dataAtual ? dayjs(dataAtual) : dayjs()
  let proxima = base

  switch (recorrencia) {
    case 'diaria':
      proxima = base.add(1, 'day')
      break
    case 'dias_uteis':
      proxima = base.add(1, 'day')
      // Pula fim de semana: 6=sábado, 0=domingo
      while (proxima.day() === 0 || proxima.day() === 6) {
        proxima = proxima.add(1, 'day')
      }
      break
    case 'semanal':
      proxima = base.add(7, 'day')
      break
    case 'mensal':
      proxima = base.add(1, 'month')
      break
  }

  return proxima.format('YYYY-MM-DD')
}

export async function criarTarefa(
  usuarioId: number,
  dados: NovaTarefa
): Promise<Resultado<Tarefa>> {
  try {
    const id = await tarefasConsultas.inserirTarefa(
      usuarioId,
      dados.titulo,
      dados.descricao ?? null,
      dados.dataVencimento ?? null,
      dados.hora ?? null,
      dados.prioridade,
      dados.recorrencia ?? null,
      agora()
    )
    const tarefa = await tarefasConsultas.buscarPorId(id)
    if (!tarefa) return { sucesso: false, erro: 'Não foi possível criar a tarefa.' }
    return { sucesso: true, dados: tarefa }
  } catch {
    return { sucesso: false, erro: 'Não foi possível criar a tarefa.' }
  }
}

export async function alterarTarefa(
  id: number,
  dados: TarefaEditada
): Promise<Resultado<Tarefa>> {
  try {
    await tarefasConsultas.atualizarTarefa(
      id,
      dados.titulo,
      dados.descricao ?? null,
      dados.dataVencimento ?? null,
      dados.hora ?? null,
      dados.prioridade,
      dados.recorrencia ?? null,
      agora()
    )
    const tarefa = await tarefasConsultas.buscarPorId(id)
    if (!tarefa) return { sucesso: false, erro: 'Tarefa não encontrada.' }
    return { sucesso: true, dados: tarefa }
  } catch {
    return { sucesso: false, erro: 'Não foi possível atualizar a tarefa.' }
  }
}

export async function excluirTarefa(id: number): Promise<Resultado<void>> {
  try {
    await tarefasConsultas.excluirTarefa(id)
    return { sucesso: true, dados: undefined }
  } catch {
    return { sucesso: false, erro: 'Não foi possível excluir a tarefa.' }
  }
}

// Retorna array: dados[0] = tarefa atualizada, dados[1] = nova ocorrência (se recorrente)
export async function alternarStatus(
  id: number,
  statusAtual: StatusTipo
): Promise<Resultado<Tarefa[]>> {
  try {
    const novoStatus: StatusTipo = statusAtual === 'pendente' ? 'concluida' : 'pendente'
    await tarefasConsultas.alternarStatusTarefa(id, novoStatus, agora())
    const tarefaAtualizada = await tarefasConsultas.buscarPorId(id)
    if (!tarefaAtualizada) return { sucesso: false, erro: 'Tarefa não encontrada.' }

    const resultado: Tarefa[] = [tarefaAtualizada]

    // Ao concluir uma tarefa recorrente, cria a próxima ocorrência
    if (novoStatus === 'concluida' && tarefaAtualizada.recorrencia) {
      const proximaData = calcularProximaData(
        tarefaAtualizada.dataVencimento,
        tarefaAtualizada.recorrencia
      )
      const novoId = await tarefasConsultas.inserirTarefa(
        tarefaAtualizada.usuarioId,
        tarefaAtualizada.titulo,
        tarefaAtualizada.descricao,
        proximaData,
        tarefaAtualizada.hora,
        tarefaAtualizada.prioridade,
        tarefaAtualizada.recorrencia,
        agora()
      )
      const novaTarefa = await tarefasConsultas.buscarPorId(novoId)
      if (novaTarefa) resultado.push(novaTarefa)
    }

    return { sucesso: true, dados: resultado }
  } catch {
    return { sucesso: false, erro: 'Não foi possível alterar o status.' }
  }
}

export async function buscarTarefasDoUsuario(usuarioId: number): Promise<Resultado<Tarefa[]>> {
  try {
    const tarefas = await tarefasConsultas.buscarPorUsuario(usuarioId)
    return { sucesso: true, dados: tarefas }
  } catch {
    return { sucesso: false, erro: 'Não foi possível carregar as tarefas.' }
  }
}
