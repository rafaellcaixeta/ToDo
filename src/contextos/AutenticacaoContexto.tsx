import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import * as armazenamento from '@/servicos/armazenamentoSeguro'
import * as autenticacaoServico from '@/servicos/autenticacaoServico'
import * as usuariosConsultas from '@/banco/consultas/usuariosConsultas'
import type { NovoUsuario, UsuarioSessao } from '@/tipos/Usuario'
import type { Resultado } from '@/tipos/Resultado'

const CHAVE_SESSAO = 'prioriza_usuario_id'

interface AutenticacaoContextoValor {
  usuarioAtual: UsuarioSessao | null
  carregando: boolean
  criarConta: (dados: NovoUsuario) => Promise<Resultado<void>>
  entrar: (email: string, senha: string) => Promise<Resultado<void>>
  sair: () => Promise<void>
}

const AutenticacaoContexto = createContext<AutenticacaoContextoValor | null>(null)

export function AutenticacaoProvider({ children }: { children: ReactNode }) {
  const [usuarioAtual, definirUsuarioAtual] = useState<UsuarioSessao | null>(null)
  const [carregando, definirCarregando] = useState(true)

  useEffect(() => {
    restaurarSessao()
  }, [])

  async function restaurarSessao() {
    try {
      const idSalvo = await armazenamento.obterItem(CHAVE_SESSAO)
      if (idSalvo) {
        const usuario = await usuariosConsultas.buscarPorId(Number(idSalvo))
        if (usuario) {
          definirUsuarioAtual({ id: usuario.id, nome: usuario.nome, email: usuario.email })
        }
      }
    } finally {
      definirCarregando(false)
    }
  }

  async function criarConta(dados: NovoUsuario): Promise<Resultado<void>> {
    const resultado = await autenticacaoServico.criarConta(dados)
    if (!resultado.sucesso) return resultado

    await armazenamento.definirItem(CHAVE_SESSAO, String(resultado.dados.id))
    definirUsuarioAtual(resultado.dados)
    return { sucesso: true, dados: undefined }
  }

  async function entrar(email: string, senha: string): Promise<Resultado<void>> {
    const resultado = await autenticacaoServico.autenticar(email, senha)
    if (!resultado.sucesso) return resultado

    await armazenamento.definirItem(CHAVE_SESSAO, String(resultado.dados.id))
    definirUsuarioAtual(resultado.dados)
    return { sucesso: true, dados: undefined }
  }

  async function sair() {
    await armazenamento.removerItem(CHAVE_SESSAO)
    definirUsuarioAtual(null)
  }

  return (
    <AutenticacaoContexto.Provider value={{ usuarioAtual, carregando, criarConta, entrar, sair }}>
      {children}
    </AutenticacaoContexto.Provider>
  )
}

export function useAutenticacaoContexto(): AutenticacaoContextoValor {
  const contexto = useContext(AutenticacaoContexto)
  if (!contexto) throw new Error('useAutenticacaoContexto deve ser usado dentro de AutenticacaoProvider')
  return contexto
}
