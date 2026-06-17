import { createContext, useContext, useReducer, useCallback, type ReactNode } from 'react'
import * as tarefasServico from '@/servicos/tarefasServico'
import type { Tarefa, NovaTarefa, TarefaEditada, StatusTipo } from '@/tipos/Tarefa'
import type { Resultado } from '@/tipos/Resultado'

interface TarefasEstado {
  tarefas: Tarefa[]
  carregando: boolean
  erro: string | null
}

type TarefasAcao =
  | { tipo: 'INICIAR_CARGA' }
  | { tipo: 'CARGA_CONCLUIDA'; tarefas: Tarefa[] }
  | { tipo: 'CARGA_FALHOU'; erro: string }
  | { tipo: 'ADICIONAR_TAREFA'; tarefa: Tarefa }
  | { tipo: 'ATUALIZAR_TAREFA'; tarefa: Tarefa }
  | { tipo: 'REMOVER_TAREFA'; id: number }

function redutorTarefas(estado: TarefasEstado, acao: TarefasAcao): TarefasEstado {
  switch (acao.tipo) {
    case 'INICIAR_CARGA':
      return { ...estado, carregando: true, erro: null }
    case 'CARGA_CONCLUIDA':
      return { tarefas: acao.tarefas, carregando: false, erro: null }
    case 'CARGA_FALHOU':
      return { ...estado, carregando: false, erro: acao.erro }
    case 'ADICIONAR_TAREFA':
      return { ...estado, tarefas: [acao.tarefa, ...estado.tarefas] }
    case 'ATUALIZAR_TAREFA':
      return {
        ...estado,
        tarefas: estado.tarefas.map((t) => (t.id === acao.tarefa.id ? acao.tarefa : t)),
      }
    case 'REMOVER_TAREFA':
      return { ...estado, tarefas: estado.tarefas.filter((t) => t.id !== acao.id) }
    default:
      return estado
  }
}

interface TarefasContextoValor {
  tarefas: Tarefa[]
  carregando: boolean
  erro: string | null
  carregarTarefas: (usuarioId: number) => Promise<void>
  criarTarefa: (usuarioId: number, dados: NovaTarefa) => Promise<Resultado<Tarefa>>
  alterarTarefa: (id: number, dados: TarefaEditada) => Promise<Resultado<Tarefa>>
  excluirTarefa: (id: number) => Promise<Resultado<void>>
  alternarStatus: (id: number, statusAtual: StatusTipo) => Promise<Resultado<Tarefa>>
}

const TarefasContexto = createContext<TarefasContextoValor | null>(null)

const estadoInicial: TarefasEstado = { tarefas: [], carregando: false, erro: null }

export function TarefasProvider({ children }: { children: ReactNode }) {
  const [estado, despachar] = useReducer(redutorTarefas, estadoInicial)

  const carregarTarefas = useCallback(async (usuarioId: number) => {
    despachar({ tipo: 'INICIAR_CARGA' })
    const resultado = await tarefasServico.buscarTarefasDoUsuario(usuarioId)
    if (resultado.sucesso) {
      despachar({ tipo: 'CARGA_CONCLUIDA', tarefas: resultado.dados })
    } else {
      despachar({ tipo: 'CARGA_FALHOU', erro: resultado.erro })
    }
  }, [])

  const criarTarefa = useCallback(async (usuarioId: number, dados: NovaTarefa): Promise<Resultado<Tarefa>> => {
    const resultado = await tarefasServico.criarTarefa(usuarioId, dados)
    if (resultado.sucesso) {
      despachar({ tipo: 'ADICIONAR_TAREFA', tarefa: resultado.dados })
    }
    return resultado
  }, [])

  const alterarTarefa = useCallback(async (id: number, dados: TarefaEditada): Promise<Resultado<Tarefa>> => {
    const resultado = await tarefasServico.alterarTarefa(id, dados)
    if (resultado.sucesso) {
      despachar({ tipo: 'ATUALIZAR_TAREFA', tarefa: resultado.dados })
    }
    return resultado
  }, [])

  const excluirTarefa = useCallback(async (id: number): Promise<Resultado<void>> => {
    const resultado = await tarefasServico.excluirTarefa(id)
    if (resultado.sucesso) {
      despachar({ tipo: 'REMOVER_TAREFA', id })
    }
    return resultado
  }, [])

  const alternarStatus = useCallback(async (id: number, statusAtual: StatusTipo): Promise<Resultado<Tarefa>> => {
    const resultado = await tarefasServico.alternarStatus(id, statusAtual)
    if (resultado.sucesso) {
      const [tarefaAtualizada, novaTarefa] = resultado.dados
      despachar({ tipo: 'ATUALIZAR_TAREFA', tarefa: tarefaAtualizada })
      if (novaTarefa) {
        despachar({ tipo: 'ADICIONAR_TAREFA', tarefa: novaTarefa })
      }
      return { sucesso: true, dados: tarefaAtualizada }
    }
    return { sucesso: false, erro: resultado.erro }
  }, [])

  return (
    <TarefasContexto.Provider
      value={{
        tarefas: estado.tarefas,
        carregando: estado.carregando,
        erro: estado.erro,
        carregarTarefas,
        criarTarefa,
        alterarTarefa,
        excluirTarefa,
        alternarStatus,
      }}
    >
      {children}
    </TarefasContexto.Provider>
  )
}

export function useTarefasContexto(): TarefasContextoValor {
  const contexto = useContext(TarefasContexto)
  if (!contexto) throw new Error('useTarefasContexto deve ser usado dentro de TarefasProvider')
  return contexto
}
