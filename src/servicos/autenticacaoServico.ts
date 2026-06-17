import * as Crypto from 'expo-crypto'
import * as usuariosConsultas from '@/banco/consultas/usuariosConsultas'
import type { NovoUsuario, UsuarioSessao } from '@/tipos/Usuario'
import type { Resultado } from '@/tipos/Resultado'

async function gerarHash(senha: string): Promise<string> {
  return Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, senha)
}

export async function criarConta(dados: NovoUsuario): Promise<Resultado<UsuarioSessao>> {
  try {
    const emailExistente = await usuariosConsultas.buscarPorEmail(dados.email)
    if (emailExistente) {
      return { sucesso: false, erro: 'Não foi possível criar a conta. Verifique os dados informados.' }
    }

    const senhaHash = await gerarHash(dados.senha)
    const agora = new Date().toISOString()
    const id = await usuariosConsultas.inserirUsuario(dados.nome, dados.email, senhaHash, agora)

    return {
      sucesso: true,
      dados: { id, nome: dados.nome, email: dados.email },
    }
  } catch {
    return { sucesso: false, erro: 'Não foi possível criar a conta. Tente novamente.' }
  }
}

export async function autenticar(email: string, senha: string): Promise<Resultado<UsuarioSessao>> {
  try {
    const usuario = await usuariosConsultas.buscarPorEmail(email)
    if (!usuario) {
      return { sucesso: false, erro: 'E-mail ou senha incorretos' }
    }

    const hashInformado = await gerarHash(senha)
    if (hashInformado !== usuario.senhaHash) {
      return { sucesso: false, erro: 'E-mail ou senha incorretos' }
    }

    return {
      sucesso: true,
      dados: { id: usuario.id, nome: usuario.nome, email: usuario.email },
    }
  } catch {
    return { sucesso: false, erro: 'Não foi possível realizar o login. Tente novamente.' }
  }
}
