export async function obterItem(chave: string): Promise<string | null> {
  return sessionStorage.getItem(chave)
}

export async function definirItem(chave: string, valor: string): Promise<void> {
  sessionStorage.setItem(chave, valor)
}

export async function removerItem(chave: string): Promise<void> {
  sessionStorage.removeItem(chave)
}
