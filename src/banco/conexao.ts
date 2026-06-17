import * as SQLite from 'expo-sqlite'

let instancia: SQLite.SQLiteDatabase | null = null

export async function obterBanco(): Promise<SQLite.SQLiteDatabase> {
  if (!instancia) {
    instancia = await SQLite.openDatabaseAsync('prioriza.db')
  }
  return instancia
}
