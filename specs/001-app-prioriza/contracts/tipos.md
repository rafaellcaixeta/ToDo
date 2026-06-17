# Contratos de Interface: Tipos e Camadas

**Feature**: 001-app-prioriza
**Data**: 2026-06-09

---

## Contratos de Serviço

Todos os serviços devolvem `Resultado<T>` — nunca lançam exceções para fora da camada de serviço.

### autenticacaoServico

```typescript
// src/servicos/autenticacaoServico.ts

criarConta(dados: NovoUsuario): Promise<Resultado<UsuarioSessao>>
// Cria hash da senha, verifica e-mail único, insere no banco, retorna sessão.

autenticar(email: string, senha: string): Promise<Resultado<UsuarioSessao>>
// Busca usuário por e-mail, compara hash, retorna sessão se válido.
```

### tarefasServico

```typescript
// src/servicos/tarefasServico.ts

criarTarefa(usuarioId: number, dados: NovaTarefa): Promise<Resultado<Tarefa>>
alterarTarefa(id: number, dados: TarefaEditada): Promise<Resultado<Tarefa>>
excluirTarefa(id: number): Promise<Resultado<void>>
alternarStatus(id: number, statusAtual: StatusTipo): Promise<Resultado<Tarefa>>
buscarTarefasDoUsuario(usuarioId: number): Promise<Resultado<Tarefa[]>>
```

---

## Contratos de Contexto

### AutenticacaoContexto

```typescript
interface AutenticacaoContextoValor {
  usuarioAtual: UsuarioSessao | null
  carregando: boolean
  entrar(email: string, senha: string): Promise<Resultado<void>>
  criarConta(dados: NovoUsuario): Promise<Resultado<void>>
  sair(): Promise<void>
}
```

### TarefasContexto

```typescript
interface TarefasContextoValor {
  tarefas: Tarefa[]
  carregando: boolean
  erro: string | null
  criarTarefa(dados: NovaTarefa): Promise<Resultado<void>>
  alterarTarefa(id: number, dados: TarefaEditada): Promise<Resultado<void>>
  excluirTarefa(id: number): Promise<Resultado<void>>
  alternarStatus(id: number): Promise<Resultado<void>>
  recarregarTarefas(): Promise<void>
}
```

---

## Contratos de Navegação (Expo Router)

| Rota | Parâmetros | Propósito |
|---|---|---|
| `/` (index) | nenhum | Redirect: auth → login, autenticado → tarefas |
| `/(auth)/login` | nenhum | Tela de Login |
| `/(auth)/criar-conta` | nenhum | Tela de Criar Conta |
| `/(app)/tarefas` | nenhum | Lista de Tarefas |
| `/(app)/tarefas/nova` | nenhum | Criar nova tarefa (id = 'nova') |
| `/(app)/tarefas/[id]` | `id: string` | Editar tarefa existente |

---

## Contratos de Componentes

### CardTarefa

```typescript
interface CardTarefaProps {
  tarefa: Tarefa
  aoAlternarStatus: (id: number) => void
  aoTocar: (id: number) => void
}
```

### BotaoPrimario

```typescript
interface BotaoPrimarioProps {
  rotulo: string
  aoTocar: () => void
  carregando?: boolean
  desabilitado?: boolean
  variante?: 'primario' | 'secundario' | 'destrutivo'
}
```

### CampoTexto

```typescript
interface CampoTextoProps {
  rotulo: string
  erro?: string
  securo?: boolean
  // + todas as TextInputProps do React Native
}
```

### BadgePrioridade

```typescript
interface BadgePrioridadeProps {
  prioridade: PrioridadeTipo
}
```

### TelaVazia

```typescript
interface TelaVaziaProps {
  mensagem: string
  submensagem?: string
}
```
