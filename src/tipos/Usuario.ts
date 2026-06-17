export interface Usuario {
  id: number
  nome: string
  email: string
  senhaHash: string
  criadoEm: string
}

export interface NovoUsuario {
  nome: string
  email: string
  senha: string
  confirmarSenha: string
}

export interface UsuarioSessao {
  id: number
  nome: string
  email: string
}
