import { useAutenticacaoContexto } from '@/contextos/AutenticacaoContexto'

export function usarAutenticacao() {
  return useAutenticacaoContexto()
}
