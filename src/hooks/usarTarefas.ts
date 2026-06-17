import { useState, useMemo } from 'react'
import { useTarefasContexto } from '@/contextos/TarefasContexto'
import type { FiltroTipo } from '@/tipos/Tarefa'

export function usarTarefas() {
  const contexto = useTarefasContexto()
  const [filtroAtivo, definirFiltroAtivo] = useState<FiltroTipo>('pendentes')
  const [termoBusca, definirTermoBusca] = useState('')

  const tarefasFiltradas = useMemo(() => {
    let resultado = contexto.tarefas

    if (filtroAtivo === 'pendentes') {
      resultado = resultado.filter((t) => t.status === 'pendente')
    } else if (filtroAtivo === 'concluidas') {
      resultado = resultado.filter((t) => t.status === 'concluida')
    }

    if (termoBusca.trim()) {
      const termo = termoBusca.toLowerCase()
      resultado = resultado.filter((t) => t.titulo.toLowerCase().includes(termo))
    }

    return resultado
  }, [contexto.tarefas, filtroAtivo, termoBusca])

  function definirFiltro(filtro: FiltroTipo) {
    definirFiltroAtivo(filtro)
  }

  function definirBusca(termo: string) {
    definirTermoBusca(termo)
  }

  return {
    ...contexto,
    filtroAtivo,
    termoBusca,
    tarefasFiltradas,
    definirFiltro,
    definirBusca,
  }
}
