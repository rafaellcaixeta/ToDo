# RELATÓRIO DE DIAGNÓSTICO DE SEGURANÇA — AUTENTICAÇÃO E AUTORIZAÇÃO (OWASP M3)

```
Aplicação: Prioriza                           Versão: 1.0.0     Data: 16/06/2026
Auditor: Análise Estática (Claude Sonnet 4.6) Escopo: OWASP Mobile Top 10 — M3
Arquivos analisados: app/(auth)/login.tsx, app/(auth)/criar-conta.tsx,
  src/contextos/AutenticacaoContexto.tsx, src/servicos/autenticacaoServico.ts,
  src/banco/consultas/tarefasConsultas.ts, src/utils/validacoes.ts,
  app/index.tsx, app/(app)/_layout.tsx, app/(app)/(tabs)/_layout.tsx
```

---

## SUMÁRIO EXECUTIVO

| Severidade | Quantidade |
|------------|-----------|
| Crítico    | 0         |
| Alto       | 3         |
| Médio      | 2         |
| Baixo      | 1         |
| **Total**  | **6**     |

**Score geral de risco: [X] Alto**

> **Contexto arquitetural:** O Prioriza é um app 100% offline — não existe backend, servidor ou JWT. Toda autenticação e autorização ocorre localmente no dispositivo. Isso não elimina os riscos de M3; ao contrário, transfere para o cliente toda a responsabilidade de controle que normalmente seria delegada ao servidor.

---

## DIAGRAMA — FLUXO DE AUTENTICAÇÃO ATUAL vs. RECOMENDADO

### Fluxo atual (vulnerável)

```
┌──────────────┐    email+senha     ┌─────────────────────────┐
│  TelaLogin   │ ─────────────────► │  autenticacaoServico     │
└──────────────┘                    │  autenticar()            │
                                    │                          │
                                    │  1. SHA256(senha)        │  ← sem sal, rápido
                                    │  2. comparar com DB      │
                                    │  3. sucesso              │
                                    └───────────┬─────────────┘
                                                │ userId (inteiro)
                                                ▼
                                    ┌─────────────────────────┐
                                    │  SecureStore /           │
                                    │  localStorage            │  ← "prioriza_usuario_id" = "3"
                                    └───────────┬─────────────┘
                                                │
                              ┌─────────────────┼─────────────────┐
                              │ Sem expiração   │ Sem rate limit   │
                              │ Sem renovação   │ Sem revogação    │
                              └─────────────────┴─────────────────┘

Autorização de dados:
  tarefasConsultas.atualizarTarefa(id, ...)
  → UPDATE tarefas SET ... WHERE id = ?   ← sem AND usuario_id = ?  ← IDOR
```

### Fluxo recomendado (seguro)

```
┌──────────────┐    email+senha     ┌─────────────────────────────────────┐
│  TelaLogin   │ ─────────────────► │  autenticacaoServico                 │
└──────────────┘                    │  autenticar()                        │
                                    │                                      │
                                    │  1. verificarTentativas(email)       │
                                    │     se > 5 em 15min → BLOQUEAR       │
                                    │  2. PBKDF2(senha, salt, 210k iter)   │
                                    │  3. timing-safe compare              │
                                    │  4. registrarTentativa(email, false) │
                                    │     ou zerarContador se sucesso      │
                                    └──────────────┬──────────────────────┘
                                                   │ sucesso
                                                   ▼
                                    ┌─────────────────────────────────────┐
                                    │  token = getRandomBytes(32) hex     │  ← 256 bits
                                    │  INSERT INTO sessoes                 │
                                    │    (token, usuario_id, expira_em)   │  ← now + 30d
                                    └──────────────┬──────────────────────┘
                                                   │ salva apenas token
                                                   ▼
                                    ┌─────────────────────────────────────┐
                                    │  SecureStore / sessionStorage        │  ← token opaco
                                    └─────────────────────────────────────┘

Restaurar sessão:
  ler token → buscarSessao(token) → validar expira_em
  → expirado? → remover → redirecionar login
  → válido? → renovar expira_em → setUsuarioAtual

Autorização de dados:
  atualizarTarefa(id, usuarioId, ...)
  → UPDATE tarefas SET ... WHERE id = ? AND usuario_id = ?   ← ownership check
```

---

## ACHADOS

---

### VULN-M3-001

```
ID: VULN-M3-001
Categoria OWASP: M3 — Insecure Authentication/Authorization
Severidade: ALTO
CWE: CWE-307 — Improper Restriction of Excessive Authentication Attempts
Componente: src/servicos/autenticacaoServico.ts — função autenticar() (linha 30)
```

**Causa raiz:**
A função `autenticar()` não possui nenhum mecanismo de limitação de tentativas. Um atacante pode chamar a função de autenticação indefinidamente — sem atraso, sem bloqueio, sem registro — executando ataques de força bruta ou de dicionário contra qualquer conta do banco local.

**Evidência:**
```typescript
// src/servicos/autenticacaoServico.ts — linha 30-48
export async function autenticar(email: string, senha: string): Promise<Resultado<UsuarioSessao>> {
  try {
    const usuario = await usuariosConsultas.buscarPorEmail(email)
    if (!usuario) {
      return { sucesso: false, erro: 'E-mail ou senha incorretos' }
      // ↑ retorna imediatamente, sem registro, sem delay, sem contador
    }
    const hashInformado = await gerarHash(senha)  // SHA256 — calculado em microssegundos
    if (hashInformado !== usuario.senhaHash) {
      return { sucesso: false, erro: 'E-mail ou senha incorretos' }
      // ↑ falha silenciosa, nenhuma penalidade aplicada
    }
    // ...
  }
}
```

**Fluxo de ataque:**
```
1. Atacante obtém acesso ao dispositivo desbloqueado (física ou remotamente via MDM)
2. Executa script em loop chamando autenticar(email, candidato) em memória
3. SHA256 sem salt: ~500.000 tentativas/segundo em hardware comum
4. Senha mínima de 6 chars com letra+número: espaço de busca ~2,8 bilhões
5. Tempo estimado para força bruta completa: ~1,5 horas
```

**Impacto (CIA):**
- Confidencialidade: **Alto** — acesso a todas as tarefas e dados do usuário
- Integridade: **Alto** — pode alterar e excluir dados após acesso
- Disponibilidade: **Baixo**

**Recomendação:**
Implementar contador de tentativas por email com backoff exponencial, usando a própria tabela SQLite:

```typescript
// src/banco/consultas/tentativasConsultas.ts (novo arquivo)
// Schema: CREATE TABLE tentativas_login (
//   email TEXT PRIMARY KEY,
//   contador INTEGER DEFAULT 0,
//   ultimo_em TEXT NOT NULL,
//   bloqueado_ate TEXT
// );

const MAX_TENTATIVAS = 5
const JANELA_MS = 15 * 60 * 1000    // 15 minutos
const BLOQUEIO_MS = 30 * 60 * 1000  // 30 minutos

export async function verificarBloqueio(email: string): Promise<boolean> {
  const banco = await obterBanco()
  const row = await banco.getFirstAsync<{ bloqueado_ate: string }>(
    'SELECT bloqueado_ate FROM tentativas_login WHERE email = ?', [email]
  )
  if (!row?.bloqueado_ate) return false
  return new Date(row.bloqueado_ate) > new Date()
}

export async function registrarTentativa(email: string, sucesso: boolean): Promise<void> {
  const banco = await obterBanco()
  const agora = new Date()
  if (sucesso) {
    await banco.runAsync('DELETE FROM tentativas_login WHERE email = ?', [email])
    return
  }
  const row = await banco.getFirstAsync<{ contador: number; ultimo_em: string }>(
    'SELECT contador, ultimo_em FROM tentativas_login WHERE email = ?', [email]
  )
  const dentroDaJanela = row && (agora.getTime() - new Date(row.ultimo_em).getTime()) < JANELA_MS
  const novoContador = dentroDaJanela ? row.contador + 1 : 1
  const bloqueadoAte = novoContador >= MAX_TENTATIVAS
    ? new Date(agora.getTime() + BLOQUEIO_MS).toISOString() : null

  await banco.runAsync(
    `INSERT INTO tentativas_login (email, contador, ultimo_em, bloqueado_ate)
     VALUES (?, ?, ?, ?)
     ON CONFLICT(email) DO UPDATE SET
       contador = ?, ultimo_em = ?, bloqueado_ate = ?`,
    [email, novoContador, agora.toISOString(), bloqueadoAte,
     novoContador, agora.toISOString(), bloqueadoAte]
  )
}

// Uso em autenticacaoServico.ts:
export async function autenticar(email: string, senha: string) {
  if (await verificarBloqueio(email)) {
    return { sucesso: false, erro: 'Muitas tentativas. Tente novamente em 30 minutos.' }
  }
  const resultado = /* ... lógica existente ... */
  await registrarTentativa(email, resultado.sucesso)
  return resultado
}
```

```
Prazo sugerido: Curto prazo
Status: Pendente
```

---

### VULN-M3-002

```
ID: VULN-M3-002
Categoria OWASP: M3 — Insecure Authentication/Authorization
Severidade: ALTO
CWE: CWE-613 — Insufficient Session Expiration
Componente: src/contextos/AutenticacaoContexto.tsx — função restaurarSessao() (linha 28)
```

**Causa raiz:**
A sessão do usuário, identificada pelo ID inteiro salvo no SecureStore, não possui data de expiração. Uma vez autenticado, o usuário permanece autenticado indefinidamente — mesmo após meses sem usar o app, troca de senha (inexistente) ou comprometimento do dispositivo. O logout é a única forma de invalidar a sessão, e ele depende de ação explícita do usuário.

**Evidência:**
```typescript
// src/contextos/AutenticacaoContexto.tsx — linha 28-40
async function restaurarSessao() {
  try {
    const idSalvo = await armazenamento.obterItem(CHAVE_SESSAO)
    if (idSalvo) {
      const usuario = await usuariosConsultas.buscarPorId(Number(idSalvo))
      if (usuario) {
        definirUsuarioAtual({ id: usuario.id, nome: usuario.nome, email: usuario.email })
        // ↑ sem verificação de validade temporal
        // ↑ sem verificação de revogação
        // ↑ sem renovação de sessão
      }
    }
  } finally {
    definirCarregando(false)
  }
}
```

**Fluxo de ataque:**
```
1. Usuário autentica no app → sessão criada sem expiração
2. Usuário empresta o dispositivo ou o perde por 6 meses
3. Qualquer pessoa com acesso físico abre o app → sessão ainda válida
4. Acesso irrestrito a todas as tarefas, sem necessidade de senha
```

**Impacto (CIA):**
- Confidencialidade: **Alto** — dados persistentemente acessíveis sem reautenticação
- Integridade: **Alto** — sessão roubada permanece utilizável indefinidamente
- Disponibilidade: **Baixo**

**Recomendação:**
Associar a sessão a uma data de expiração e validá-la a cada inicialização do app:

```typescript
// src/banco/consultas/sessoesConsultas.ts (novo arquivo)
// Schema: CREATE TABLE sessoes (
//   token TEXT PRIMARY KEY,
//   usuario_id INTEGER NOT NULL,
//   criado_em TEXT NOT NULL,
//   expira_em TEXT NOT NULL,
//   FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
// );

const DURACAO_SESSAO_DIAS = 30

export async function criarSessao(usuarioId: number): Promise<string> {
  const bytes = Crypto.getRandomBytes(32)
  const token = Array.from(bytes).map(b => b.toString(16).padStart(2, '0')).join('')
  const agora = new Date()
  const expira = new Date(agora.getTime() + DURACAO_SESSAO_DIAS * 86400000)
  const banco = await obterBanco()
  await banco.runAsync(
    'INSERT INTO sessoes (token, usuario_id, criado_em, expira_em) VALUES (?, ?, ?, ?)',
    [token, usuarioId, agora.toISOString(), expira.toISOString()]
  )
  return token
}

export async function validarSessao(token: string): Promise<number | null> {
  const banco = await obterBanco()
  const row = await banco.getFirstAsync<{ usuario_id: number; expira_em: string }>(
    'SELECT usuario_id, expira_em FROM sessoes WHERE token = ?', [token]
  )
  if (!row) return null
  if (new Date(row.expira_em) < new Date()) {
    await banco.runAsync('DELETE FROM sessoes WHERE token = ?', [token])
    return null  // sessão expirada
  }
  return row.usuario_id
}

// Em AutenticacaoContexto.tsx — restaurarSessao():
const token = await armazenamento.obterItem('prioriza_sessao_token')
if (token) {
  const usuarioId = await validarSessao(token)
  if (usuarioId) {
    const usuario = await usuariosConsultas.buscarPorId(usuarioId)
    if (usuario) definirUsuarioAtual(...)
  } else {
    await armazenamento.removerItem('prioriza_sessao_token')
    // sessão expirada → permanece na tela de login
  }
}
```

```
Prazo sugerido: Curto prazo
Status: Pendente
```

---

### VULN-M3-003

```
ID: VULN-M3-003
Categoria OWASP: M3 — Insecure Authentication/Authorization
Severidade: ALTO
CWE: CWE-639 — Authorization Bypass Through User-Controlled Key (IDOR)
Componente: src/banco/consultas/tarefasConsultas.ts — linhas 80-113
```

**Causa raiz:**
As operações de escrita no banco de dados (atualizar, excluir, alternar status) identificam os registros apenas pelo `id` da tarefa, sem verificar se o `usuario_id` da tarefa corresponde ao usuário autenticado. Isso configura uma vulnerabilidade de **Insecure Direct Object Reference (IDOR)**: qualquer código que execute as consultas com um ID arbitrário consegue modificar registros de outros usuários.

**Evidência:**
```typescript
// src/banco/consultas/tarefasConsultas.ts

// Linha 80-96: IDOR em atualização
export async function atualizarTarefa(id: number, titulo: string, ...) {
  await banco.runAsync(
    `UPDATE tarefas SET titulo = ?, ... WHERE id = ?`,  // ← sem AND usuario_id = ?
    [titulo, ..., id]
  )
}

// Linha 98-100: IDOR em exclusão
export async function excluirTarefa(id: number) {
  await banco.runAsync('DELETE FROM tarefas WHERE id = ?', [id])  // ← sem AND usuario_id = ?
}

// Linha 103-113: IDOR em toggle de status
export async function alternarStatusTarefa(id: number, novoStatus: StatusTipo, ...) {
  await banco.runAsync(
    'UPDATE tarefas SET status = ?, atualizado_em = ? WHERE id = ?',  // ← sem AND usuario_id = ?
    [novoStatus, atualizadoEm, id]
  )
}
```

**Fluxo de ataque:**
```
1. Usuário A (id=1) autentica no app normalmente
2. Usuário A sabe (por enumeração ou observação) que a tarefa id=47 pertence ao Usuário B (id=2)
3. Chamada direta (ex: via React DevTools, script de automação ou cliente modificado):
   await tarefasConsultas.excluirTarefa(47)
   → DELETE FROM tarefas WHERE id = 47
   → SUCESSO — tarefa do Usuário B foi deletada sem verificação de ownership
4. O banco não rejeita porque a query não inclui verificação de usuario_id
```

**Impacto (CIA):**
- Confidencialidade: **Médio** — leitura já filtrada por usuário em `buscarPorUsuario`
- Integridade: **Alto** — qualquer tarefa do banco pode ser modificada ou deletada por qualquer usuário autenticado
- Disponibilidade: **Alto** — exclusão de dados de outros usuários é permanente

**Recomendação:**
Adicionar o `usuario_id` como critério obrigatório em todas as queries de escrita:

```typescript
// src/banco/consultas/tarefasConsultas.ts — versão corrigida

export async function atualizarTarefa(
  id: number,
  usuarioId: number,   // ← parâmetro adicionado
  titulo: string,
  // ...demais parâmetros
): Promise<void> {
  const banco = await obterBanco()
  const resultado = await banco.runAsync(
    `UPDATE tarefas SET titulo = ?, descricao = ?, data_vencimento = ?,
     hora = ?, prioridade = ?, recorrencia = ?, atualizado_em = ?
     WHERE id = ? AND usuario_id = ?`,   // ← ownership check
    [titulo, descricao, dataVencimento, hora, prioridade, recorrencia, atualizadoEm,
     id, usuarioId]  // ← usuarioId adicionado
  )
  // Verificar se alguma linha foi realmente afetada:
  if (resultado.changes === 0) {
    throw new Error('Tarefa não encontrada ou acesso negado')
  }
}

export async function excluirTarefa(id: number, usuarioId: number): Promise<void> {
  const banco = await obterBanco()
  const resultado = await banco.runAsync(
    'DELETE FROM tarefas WHERE id = ? AND usuario_id = ?',  // ← ownership check
    [id, usuarioId]
  )
  if (resultado.changes === 0) {
    throw new Error('Tarefa não encontrada ou acesso negado')
  }
}

export async function alternarStatusTarefa(
  id: number,
  usuarioId: number,   // ← parâmetro adicionado
  novoStatus: StatusTipo,
  atualizadoEm: string
): Promise<void> {
  const banco = await obterBanco()
  await banco.runAsync(
    'UPDATE tarefas SET status = ?, atualizado_em = ? WHERE id = ? AND usuario_id = ?',
    [novoStatus, atualizadoEm, id, usuarioId]
  )
}
```

```
Prazo sugerido: Imediato
Status: Pendente
```

---

### VULN-M3-004

```
ID: VULN-M3-004
Categoria OWASP: M3 — Insecure Authentication/Authorization
Severidade: MÉDIO
CWE: CWE-284 — Improper Access Control
Componente: app/(app)/_layout.tsx (ausência de guard), app/index.tsx (único ponto de controle)
```

**Causa raiz:**
A verificação de autenticação está implementada apenas em `app/index.tsx` (rota raiz). Os layouts intermediários `app/(app)/_layout.tsx` e `app/(app)/(tabs)/_layout.tsx` não possuem guard de autenticação. No build web, é possível navegar diretamente para qualquer rota protegida via URL, contornando completamente a verificação do index.

**Evidência:**
```typescript
// app/index.tsx — ÚNICO guard existente
export default function Inicio() {
  const { usuarioAtual, carregando } = usarAutenticacao()
  if (usuarioAtual) return <Redirect href="/(app)/tarefas" />
  return <Redirect href="/(auth)/login" />   // ← funciona apenas se esta rota for carregada primeiro
}

// app/(app)/_layout.tsx — SEM verificação de autenticação
export default function AppLayout() {
  return (
    <TarefasProvider>
      <Stack screenOptions={{ ... }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="tarefas/[id]" options={{ title: 'Nova tarefa' }} />
      </Stack>
    </TarefasProvider>
  )
  // ↑ sem usarAutenticacao(), sem Redirect para login
}
```

**Fluxo de ataque (build web):**
```
1. Usuário não autenticado abre o browser
2. Digita diretamente: http://localhost:19006/(app)/tarefas/nova
3. expo-router carrega a rota /(app)/tarefas/[id] com id="nova"
4. app/index.tsx NÃO é carregado — deep-link vai direto para o componente
5. TelaFormularioTarefa renderiza o formulário de criação
6. usuarioAtual = null → formulário visível, porém aoSubmeter() retorna sem criar
7. Usuário vê shell do app autenticado sem credenciais
```

**Impacto (CIA):**
- Confidencialidade: **Médio** — UI da área autenticada exposta; dados não carregados por falta de usuarioAtual
- Integridade: **Baixo** — operações de escrita verificam usuarioAtual antes de prosseguir
- Disponibilidade: **Baixo**

**Recomendação:**
Centralizar o guard no layout `(app)`, garantindo que qualquer rota filha seja protegida:

```typescript
// app/(app)/_layout.tsx — versão corrigida
import { Redirect, Stack } from 'expo-router'
import { TarefasProvider } from '@/contextos/TarefasContexto'
import { usarAutenticacao } from '@/hooks/usarAutenticacao'
import { ActivityIndicator, View } from 'react-native'
import { cores } from '@/constantes/cores'

export default function AppLayout() {
  const { usuarioAtual, carregando } = usarAutenticacao()

  if (carregando) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator color={cores.verdeMusgoPrincipal} />
      </View>
    )
  }

  if (!usuarioAtual) {
    return <Redirect href="/(auth)/login" />   // ← proteção centralizada no layout
  }

  return (
    <TarefasProvider>
      <Stack screenOptions={{ ... }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="tarefas/[id]" options={{ title: 'Nova tarefa' }} />
      </Stack>
    </TarefasProvider>
  )
}
```

Com esse guard no layout `(app)`, qualquer tentativa de acesso direto a qualquer sub-rota autenticada resulta em redirecionamento imediato para o login.

```
Prazo sugerido: Curto prazo
Status: Pendente
```

---

### VULN-M3-005

```
ID: VULN-M3-005
Categoria OWASP: M3 — Insecure Authentication/Authorization
Severidade: MÉDIO
CWE: CWE-521 — Weak Password Requirements
Componente: src/utils/validacoes.ts — função validarSenha() (linha 15)
```

**Causa raiz:**
A política de senha exige apenas 6 caracteres com ao menos uma letra e um número. Não há requisito de caractere especial, não há requisito de maiúscula, e não há limite máximo de tentativas (VULN-M3-001). A combinação de senha curta + hash rápido (SHA-256 sem salt — VULN-M1-001) + ausência de rate limiting cria uma superfície de ataque ampla.

**Evidência:**
```typescript
// src/utils/validacoes.ts — linha 15-22
export function validarSenha(senha: string): string | true {
  if (!senha) return 'Campo obrigatório'
  if (senha.length < 6) return 'A senha deve ter no mínimo 6 caracteres'
  // ↑ mínimo de apenas 6 caracteres
  const temLetra = /[a-zA-Z]/.test(senha)
  const temNumero = /[0-9]/.test(senha)
  if (!temLetra || !temNumero) return 'A senha deve conter pelo menos uma letra e um número'
  // ↑ sem maiúscula obrigatória, sem caractere especial, sem comprimento máximo
  return true
}

// Exemplos de senhas válidas aceitas atualmente:
// "abc123"  →  6 chars, letras + número  → VÁLIDA (trivialmente quebrável)
// "aaaaaa1" →  idem                       → VÁLIDA
```

**Análise do espaço de senhas com a política atual:**
```
Charset disponível: 26 letras min. + 10 dígitos = 36 chars (sem maiúscula/especial obrigatório)
Comprimento mínimo: 6 chars
Espaço total (6 chars): 36^6 ≈ 2,18 bilhões de combinações
Com SHA-256 no hardware atual: ~500M hashes/segundo
Tempo de força bruta completa: ~4 segundos para 6 chars
```

**Recomendação:**
```typescript
// src/utils/validacoes.ts — função validarSenha() corrigida
export function validarSenha(senha: string): string | true {
  if (!senha) return 'Campo obrigatório'
  if (senha.length < 8) return 'A senha deve ter no mínimo 8 caracteres'
  if (senha.length > 128) return 'A senha deve ter no máximo 128 caracteres'
  const temMaiuscula = /[A-Z]/.test(senha)
  const temMinuscula = /[a-z]/.test(senha)
  const temNumero = /[0-9]/.test(senha)
  const temEspecial = /[^A-Za-z0-9]/.test(senha)
  if (!temMaiuscula) return 'A senha deve conter pelo menos uma letra maiúscula'
  if (!temMinuscula) return 'A senha deve conter pelo menos uma letra minúscula'
  if (!temNumero) return 'A senha deve conter pelo menos um número'
  if (!temEspecial) return 'A senha deve conter pelo menos um caractere especial (!@#$%...)'
  return true
}
// Exemplo de senha mínima válida: "Senha@8" — 7 chars
// Espaço resultante (8 chars com 4 classes): 94^8 ≈ 6,1 quadrilhões de combinações
```

```
Prazo sugerido: Médio prazo
Status: Pendente
```

---

### VULN-M3-006

```
ID: VULN-M3-006
Categoria OWASP: M3 — Insecure Authentication/Authorization
Severidade: BAIXO
CWE: CWE-308 — Use of Single-factor Authentication
Componente: app/(auth)/login.tsx — ausência de segundo fator
```

**Causa raiz:**
O app utiliza exclusivamente autenticação por senha (fator único). Para um app de produtividade com dados pessoais armazenados localmente, a ausência de autenticação biométrica reduz a proteção em cenários de dispositivo desbloqueado nas mãos de terceiro. O Expo disponibiliza `expo-local-authentication` para biometria (Touch ID, Face ID, impressão digital Android) sem necessidade de bridging nativo customizado.

**Impacto (CIA):**
- Confidencialidade: **Baixo** — mitigaria acesso físico, mas não é bloqueador crítico para MVP
- Integridade: **Baixo**
- Disponibilidade: **Baixo**

**Recomendação:**
Adicionar opção de desbloqueio biométrico após autenticação inicial:

```typescript
// Instalar: npx expo install expo-local-authentication

import * as LocalAuthentication from 'expo-local-authentication'

async function autenticarComBiometria(): Promise<boolean> {
  const compativel = await LocalAuthentication.hasHardwareAsync()
  const cadastrado = await LocalAuthentication.isEnrolledAsync()
  if (!compativel || !cadastrado) return false

  const resultado = await LocalAuthentication.authenticateAsync({
    promptMessage: 'Confirme sua identidade para acessar o Prioriza',
    cancelLabel: 'Usar senha',
    disableDeviceFallback: false,
  })
  return resultado.success
}

// Uso em restaurarSessao(): após validar o token,
// solicitar biometria antes de definirUsuarioAtual(...)
```

```
Prazo sugerido: Longo prazo (pós-MVP)
Status: Pendente
```

---

## VERIFICAÇÕES NEGATIVAS (sem achados)

| Verificação | Resultado |
|---|---|
| JWT: algoritmo fraco (none, HS256 com chave default) | ✅ N/A — app offline, sem JWT |
| OAuth/OIDC: state parameter, PKCE | ✅ N/A — sem fluxo OAuth |
| Tokens expostos em logs ou console.log | ✅ Nenhum log de dados de autenticação |
| Senha transmitida em plain text na rede | ✅ N/A — sem comunicação de rede |
| secureTextEntry desabilitado em campos de senha | ✅ Todos os campos de senha têm `secureTextEntry` |
| Autofill de senha habilitado indevidamente | ✅ Campos de senha com `secureTextEntry` bloqueiam autofill inseguro |
| Validação de email apenas no cliente (sem sanitização) | ✅ Regex simples, suficiente para app local |

---

## PLANO DE REMEDIAÇÃO

**Prioridade 1 — Imediato:**
VULN-M3-003 — Adicionar `AND usuario_id = ?` em todas as queries de escrita em `tarefasConsultas.ts`. É uma mudança cirúrgica de 3 linhas SQL que elimina o IDOR completamente. Requer passar `usuarioAtual.id` como argumento nas chamadas do serviço.

**Prioridade 2 — Curto prazo:**
- VULN-M3-001 — Implementar tabela `tentativas_login` e lógica de bloqueio em `autenticacaoServico.ts`.
- VULN-M3-002 — Implementar tabela `sessoes` com `expira_em` e migrar SecureStore para armazenar token opaco.
- VULN-M3-004 — Adicionar guard de autenticação no `app/(app)/_layout.tsx`.

**Prioridade 3 — Médio/longo prazo:**
- VULN-M3-005 — Aumentar requisitos de complexidade de senha para 8 chars com 4 classes.
- VULN-M3-006 — Integrar `expo-local-authentication` como fator adicional opcional.

**Observação sobre interdependências:**
As correções de VULN-M3-001 e VULN-M3-002 dependem da correção de VULN-M1-001 (hash de senha) e VULN-M1-002 (token de sessão) do relatório M1, pois compartilham a mesma camada de persistência. Recomenda-se implementar as correções de M1 primeiro e depois aplicar as de M3 sobre a base corrigida.

**Re-auditoria sugerida após:** implementação de VULN-M3-001, VULN-M3-002 e VULN-M3-003.
