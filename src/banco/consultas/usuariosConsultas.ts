import { obterBanco } from '../conexao'
import type { Usuario } from '@/tipos/Usuario'

interface UsuarioBanco {
  id: number
  nome: string
  email: string
  senha_hash: string
  criado_em: string
}

function mapearUsuario(row: UsuarioBanco): Usuario {
  return {
    id: row.id,
    nome: row.nome,
    email: row.email,
    senhaHash: row.senha_hash,
    criadoEm: row.criado_em,
  }
}

export async function inserirUsuario(
  nome: string,
  email: string,
  senhaHash: string,
  criadoEm: string
): Promise<number> {
  const banco = await obterBanco()
  const resultado = await banco.runAsync(
    'INSERT INTO usuarios (nome, email, senha_hash, criado_em) VALUES (?, ?, ?, ?)',
    [nome, email, senhaHash, criadoEm]
  )
  return resultado.lastInsertRowId
}

export async function buscarPorEmail(email: string): Promise<Usuario | null> {
  const banco = await obterBanco()
  const row = await banco.getFirstAsync<UsuarioBanco>(
    'SELECT * FROM usuarios WHERE email = ? LIMIT 1',
    [email]
  )
  return row ? mapearUsuario(row) : null
}

export async function buscarPorId(id: number): Promise<Usuario | null> {
  const banco = await obterBanco()
  const row = await banco.getFirstAsync<UsuarioBanco>(
    'SELECT * FROM usuarios WHERE id = ? LIMIT 1',
    [id]
  )
  return row ? mapearUsuario(row) : null
}
