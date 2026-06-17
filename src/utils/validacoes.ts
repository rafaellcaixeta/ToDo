const REGEX_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function validarEmail(email: string): string | true {
  if (!email.trim()) return 'Campo obrigatório'
  if (email.length > 254) return 'O e-mail deve ter no máximo 254 caracteres'
  if (!REGEX_EMAIL.test(email)) return 'Informe um e-mail válido'
  return true
}

export function validarNome(nome: string): string | true {
  if (!nome.trim()) return 'O nome é obrigatório'
  if (nome.trim().length < 2) return 'O nome deve ter no mínimo 2 caracteres'
  return true
}

export function validarSenha(senha: string): string | true {
  if (!senha) return 'Campo obrigatório'
  if (senha.length < 8) return 'A senha deve ter no mínimo 8 caracteres'
  if (senha.length > 128) return 'A senha deve ter no máximo 128 caracteres'
  if (!/[A-Z]/.test(senha)) return 'A senha deve conter pelo menos uma letra maiúscula'
  if (!/[a-z]/.test(senha)) return 'A senha deve conter pelo menos uma letra minúscula'
  if (!/[0-9]/.test(senha)) return 'A senha deve conter pelo menos um número'
  if (!/[^A-Za-z0-9]/.test(senha)) return 'A senha deve conter pelo menos um caractere especial'
  return true
}

export function validarConfirmacaoSenha(senha: string, confirmacao: string): string | true {
  if (!confirmacao) return 'Campo obrigatório'
  if (senha !== confirmacao) return 'As senhas não coincidem'
  return true
}

export function validarTitulo(titulo: string): string | true {
  if (!titulo.trim()) return 'O título é obrigatório'
  return true
}
