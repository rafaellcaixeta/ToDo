import dayjs from 'dayjs'
import 'dayjs/locale/pt-br'
import type { PrioridadeTipo } from '@/tipos/Tarefa'

dayjs.locale('pt-br')

export function formatarData(iso: string | null): string {
  if (!iso) return ''
  return dayjs(iso).format('DD/MM/YYYY')
}

export function formatarDataRelativa(iso: string | null): string {
  if (!iso) return ''
  const data = dayjs(iso)
  const hoje = dayjs().startOf('day')
  const diff = data.startOf('day').diff(hoje, 'day')

  if (diff === 0) return 'Hoje'
  if (diff === 1) return 'Amanhã'
  if (diff === -1) return 'Ontem'
  if (diff < 0) return `Vencida há ${Math.abs(diff)} dias`
  return formatarData(iso)
}

export function formatarPrioridade(prioridade: PrioridadeTipo): string {
  const mapa: Record<PrioridadeTipo, string> = {
    baixa: 'Baixa',
    media: 'Média',
    alta: 'Alta',
  }
  return mapa[prioridade]
}
