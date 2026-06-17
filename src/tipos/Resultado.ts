export type Resultado<T> =
  | { sucesso: true; dados: T }
  | { sucesso: false; erro: string }
