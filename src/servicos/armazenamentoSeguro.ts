import * as SecureStore from 'expo-secure-store'

export async function obterItem(chave: string): Promise<string | null> {
  return SecureStore.getItemAsync(chave)
}

export async function definirItem(chave: string, valor: string): Promise<void> {
  await SecureStore.setItemAsync(chave, valor)
}

export async function removerItem(chave: string): Promise<void> {
  await SecureStore.deleteItemAsync(chave)
}
