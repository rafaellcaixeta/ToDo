# Tasks: Prioriza — MVP Completo

**Branch**: `001-app-prioriza` | **Data**: 2026-06-09 | **Prazo**: 17/06/2026

**Input**: Design documents em `specs/001-app-prioriza/`

**Documentos base**: plan.md · spec.md · data-model.md · contracts/tipos.md · contracts/banco.md · research.md · quickstart.md

**Sem testes automatizados** — validação manual via `quickstart.md` (não solicitado TDD).

## Formato: `[ID] [P?] [Story?] Descrição com caminho de arquivo`

- **[P]**: Pode rodar em paralelo (arquivos diferentes, sem dependência de task incompleta)
- **[Story]**: User Story da spec.md que esta task atende (US1–US5)
- Todo arquivo deve ter caminho exato

---

## Phase 1: Setup (Infraestrutura Compartilhada)

**Objetivo**: Projeto inicializado, rodando no Expo Go com estrutura de pastas, constantes visuais e tipos TypeScript prontos.

**⚠️ CRÍTICO**: Nenhuma fase posterior pode começar antes desta estar completa.

- [x] T001 Criar projeto Expo com TypeScript: `npx create-expo-app prioriza --template blank-typescript`
- [x] T002 Instalar dependências Expo: `npx expo install expo-router expo-sqlite expo-crypto expo-secure-store expo-font expo-splash-screen @expo-google-fonts/inter @react-native-community/datetimepicker react-native-safe-area-context react-native-screens react-native-gesture-handler`
- [x] T003 Instalar dependências npm: `npm install react-hook-form dayjs`
- [x] T004 [P] Configurar `tsconfig.json` com `strict: true`, `baseUrl: "."` e `paths: { "@/*": ["src/*"] }`
- [x] T005 [P] Configurar `babel.config.js` com preset `expo-router/babel`
- [x] T006 Verificar alias `@/` com um import de teste — confirmar resolução antes de criar qualquer arquivo em `src/`
- [x] T007 [P] Criar `src/constantes/cores.ts` com paleta completa: verde musgo (#5C7A4E e variações), creme (#F5F0E4 e variações), prioridades (terracota, âmbar, verde claro), feedback
- [x] T008 [P] Criar `src/constantes/tipografia.ts` com tamanhos (12/14/16/18/22/28), pesos (400/600/700) e família `'Inter'`
- [x] T009 [P] Criar `src/constantes/espacamentos.ts` com escala: 4, 8, 12, 16, 24, 32, 48
- [x] T010 [P] Criar `src/tipos/Resultado.ts` com `type Resultado<T> = { sucesso: true; dados: T } | { sucesso: false; erro: string }`
- [x] T011 [P] Criar `src/tipos/Usuario.ts` com interfaces `Usuario`, `NovoUsuario`, `UsuarioSessao`
- [x] T012 [P] Criar `src/tipos/Tarefa.ts` com interfaces `Tarefa`, `NovaTarefa`, `TarefaEditada` e types `PrioridadeTipo`, `StatusTipo`, `FiltroTipo`
- [x] T013 [P] Criar `src/utils/validacoes.ts` com funções: `validarEmail(email)`, `validarSenha(senha)`, `validarNome(nome)` — retornam `string | true` (mensagem de erro ou true se válido)
- [x] T014 [P] Criar `src/utils/formatadores.ts` com funções: `formatarData(iso: string): string` via dayjs, `formatarPrioridade(p: PrioridadeTipo): string` retornando label PT-BR
- [x] T015 Criar skeleton de `app/_layout.tsx` com `SplashScreen.preventAutoHideAsync()` + `useFonts(Inter_400Regular, Inter_600SemiBold, Inter_700Bold)` + `SplashScreen.hideAsync()` após fontes carregadas

**Checkpoint**: `npx expo start --clear` abre no Expo Go, exibe splash screen e tela em branco sem erros no console. Alias `@/` resolvido.

---

## Phase 2: Foundational (Banco de Dados — Bloqueia Todas as User Stories)

**Objetivo**: SQLite inicializando, schema criado, todas as queries implementadas e testadas via console antes de qualquer UI.

**⚠️ CRÍTICO**: Nenhuma User Story pode começar antes desta fase estar completa e verificada.

- [x] T016 Criar `src/banco/conexao.ts` — singleton que expõe `obterBanco(): Promise<SQLiteDatabase>` usando `SQLite.openDatabaseAsync('prioriza.db')` (API assíncrona v14+)
- [x] T017 Criar `src/banco/schema.ts` — função `inicializarSchema(banco)` com `CREATE TABLE IF NOT EXISTS usuarios` + `CREATE TABLE IF NOT EXISTS tarefas` + índices (`idx_usuarios_email`, `idx_tarefas_usuario_id`) conforme DDL em `contracts/banco.md`
- [x] T018 Integrar `inicializarBanco()` no `app/_layout.tsx` com estado `inicializado: boolean` — nenhuma rota renderiza até a Promise resolver; SplashScreen mantida visível durante a inicialização
- [x] T019 [P] Criar `src/banco/consultas/usuariosConsultas.ts` com: `inserirUsuario(nome, email, senhaHash, criadoEm): Promise<number>` e `buscarPorEmail(email): Promise<Usuario | null>` — usar `runAsync` e `getFirstAsync`
- [x] T020 [P] Criar `src/banco/consultas/tarefasConsultas.ts` com: `inserirTarefa`, `buscarPorUsuario(usuarioId)`, `buscarPorTitulo(usuarioId, termo)`, `atualizarTarefa`, `excluirTarefa`, `alternarStatusTarefa` — usar `runAsync`, `getAllAsync`, `getFirstAsync`

**Checkpoint**: Banco inicia sem erro. Insert + select de usuário e tarefa confirmados por `console.log` (sem UI). Schema verificado. Queries funcionando com a API assíncrona.

---

## Phase 3: User Story 1 — Criação de Conta (Priority: P1) 🎯

**Goal**: O usuário consegue criar uma conta local com todas as validações (e-mail único, senha forte, confirmação) e é autenticado automaticamente após o cadastro.

**Independent Test**: Abrir o app, tocar em "Criar conta", testar todas as validações e completar o fluxo até chegar na tela de Lista de Tarefas. (Cenário 1 do quickstart.md)

### Implementação — User Story 1

- [x] T021 [US1] Criar `src/servicos/autenticacaoServico.ts` com função `criarConta(dados: NovoUsuario): Promise<Resultado<UsuarioSessao>>` — gera hash SHA-256 com `Crypto.digestStringAsync`, verifica e-mail único via `buscarPorEmail`, insere via `inserirUsuario`, retorna `Resultado<UsuarioSessao>`
- [x] T022 [US1] Criar `src/contextos/AutenticacaoContexto.tsx` — Provider com estado `usuarioAtual: UsuarioSessao | null`, `carregando: boolean` e função `criarConta(dados: NovoUsuario): Promise<Resultado<void>>` que chama o serviço e atualiza o estado
- [x] T023 [US1] Criar `src/hooks/usarAutenticacao.ts` — retorna o valor do `AutenticacaoContexto` com guard de contexto (lança erro se usado fora do Provider)
- [x] T024 [P] [US1] Criar `src/componentes/botoes/BotaoPrimario.tsx` com 3 variantes (`primario` | `secundario` | `destrutivo`), prop `carregando` (spinner) e `desabilitado` — estilos de `src/constantes/cores.ts` e `tipografia.ts`
- [x] T025 [P] [US1] Criar `src/componentes/formularios/CampoTexto.tsx` — TextInput com label acima, borda colorida em foco/erro, mensagem de erro inline abaixo do campo — estilos de `src/constantes/`
- [x] T026 [US1] Criar `app/(auth)/_layout.tsx` — Stack do expo-router sem header para o grupo auth
- [x] T027 [US1] Criar `app/(auth)/criar-conta.tsx` — formulário com react-hook-form: campos Nome, E-mail, Senha, Confirmar Senha; validações RF-003 a RF-009 inline (obrigatório, e-mail válido, e-mail duplicado, senha ≥6 chars, senha com letra+número, senhas iguais); KeyboardAvoidingView + ScrollView; chama `criarConta` do hook; navega para `/(app)/tarefas` em sucesso
- [x] T028 [US1] Criar `app/index.tsx` — redireciona para `/(auth)/login` se `usuarioAtual === null`, para `/(app)/tarefas` se autenticado; usa `usarAutenticacao`

**Checkpoint**: Criar conta com todas as validações funcionando inline. Após criar conta, navegar para a tela de tarefas. Todos os cenários de erro do Cenário 1 do quickstart exibem mensagem correta no campo.

---

## Phase 4: User Story 2 — Login (Priority: P1)

**Goal**: O usuário com conta existente consegue fazer login com credenciais corretas, e a sessão é mantida entre encerramentos do app.

**Independent Test**: Com uma conta criada, fazer login com credenciais corretas e incorretas. Fechar e reabrir o app — deve ir direto para a lista de tarefas. (Cenário 2 do quickstart.md)

### Implementação — User Story 2

- [x] T029 [US2] Estender `src/servicos/autenticacaoServico.ts` com função `autenticar(email: string, senha: string): Promise<Resultado<UsuarioSessao>>` — busca por e-mail, compara hash SHA-256, retorna sessão ou erro genérico "E-mail ou senha incorretos"
- [x] T030 [US2] Estender `src/contextos/AutenticacaoContexto.tsx` com: função `entrar(email, senha): Promise<Resultado<void>>`, função `sair(): Promise<void>`, e persistência de sessão via `SecureStore.setItemAsync('usuario_id', ...)` — na inicialização do Provider, verificar SecureStore e restaurar `usuarioAtual` se `user_id` existir
- [x] T031 [US2] Criar `app/(auth)/login.tsx` — formulário com react-hook-form: campos E-mail e Senha; validações RF-010 a RF-012 inline (obrigatório, credenciais incorretas); KeyboardAvoidingView; link para `/(auth)/criar-conta`; chama `entrar` do hook; navega para `/(app)/tarefas` em sucesso
- [x] T032 [US2] Atualizar `app/index.tsx` para aguardar `carregando === false` do contexto antes de redirecionar — evitar flash de tela errada durante restauração de sessão do SecureStore
- [x] T033 [US2] Criar `app/(app)/_layout.tsx` — Stack com header exibindo "Prioriza" e botão de logout no canto direito que chama `sair()` e redireciona para `/(auth)/login`

**Checkpoint**: Login com credenciais corretas → navega para lista. Login com credenciais incorretas → exibe "E-mail ou senha incorretos" (sem indicar qual campo). Fechar e reabrir app → vai direto para lista sem pedir login. Logout → volta para login.

---

## Phase 5: User Story 3 — Gerenciar Tarefas (Priority: P1)

**Goal**: O usuário autenticado consegue criar, visualizar, editar e excluir tarefas com título, descrição opcional, data de vencimento opcional e prioridade.

**Independent Test**: Criar tarefa só com título (prioridade padrão Média), criar tarefa completa, editar, excluir com confirmação, cancelar sem salvar. (Cenário 3 do quickstart.md)

### Implementação — User Story 3

- [x] T034 [US3] Criar `src/servicos/tarefasServico.ts` com: `criarTarefa(usuarioId, dados: NovaTarefa): Promise<Resultado<Tarefa>>`, `alterarTarefa(id, dados: TarefaEditada): Promise<Resultado<Tarefa>>`, `excluirTarefa(id): Promise<Resultado<void>>` e `buscarTarefasDoUsuario(usuarioId): Promise<Resultado<Tarefa[]>>`
- [x] T035 [US3] Criar `src/contextos/TarefasContexto.tsx` — Provider com estado `tarefas: Tarefa[]`, `carregando: boolean`, `erro: string | null`; funções `criarTarefa`, `alterarTarefa`, `excluirTarefa`, `recarregarTarefas`; carrega tarefas do usuário autenticado na montagem
- [x] T036 [US3] Criar `src/hooks/usarTarefas.ts` — retorna o valor do `TarefasContexto` com guard de contexto
- [x] T037 [P] [US3] Criar `src/componentes/tarefas/BadgePrioridade.tsx` — pílula com texto e cor por prioridade: Baixa (verde claro), Média (âmbar), Alta (terracota) — cores de `src/constantes/cores.ts`
- [x] T038 [P] [US3] Criar `src/componentes/tarefas/SeletorPrioridade.tsx` — radio group inline com 3 opções (Baixa / Média / Alta); destaca a opção selecionada com cor da prioridade
- [x] T039 [P] [US3] Criar `src/componentes/tarefas/TelaVazia.tsx` — exibe mensagem principal e submensagem opcionais com ícone, centralizado na tela
- [x] T040 [P] [US3] Criar `src/componentes/tarefas/DialogConfirmacao.tsx` — Modal com título, mensagem e dois botões (Cancelar | Confirmar); prop `onConfirmar: () => void`
- [x] T041 [P] [US3] Criar `src/componentes/tarefas/SeletorData.tsx` — wrapper do `DateTimePicker` do `@react-native-community/datetimepicker`; exibe botão com data formatada via dayjs; abre Modal com picker; `Platform.OS === 'ios'` usa mode `spinner`, Android usa `default`
- [x] T042 [US3] Criar `src/componentes/tarefas/CardTarefa.tsx` — card completo: indicador de status circular à esquerda, título (normal), `BadgePrioridade`, data de vencimento formatada via `formatarData`, borda esquerda colorida por prioridade; props: `tarefa`, `aoAlternarStatus`, `aoTocar`
- [x] T043 [US3] Criar `app/(app)/tarefas/index.tsx` — FlatList de tarefas com: `TelaVazia` quando lista vazia (RF-031), FAB "+" que navega para `/tarefas/nova`, toque no card navega para `/tarefas/[id]`; provê `TarefasContexto`
- [x] T044 [US3] Criar `app/(app)/tarefas/[id].tsx` — tela de Criar (quando `id === 'nova'`) e Editar (quando `id` é número); react-hook-form com campos Título, Descrição, `SeletorData`, `SeletorPrioridade`; RF-016 (título obrigatório); RF-017 (prioridade padrão Média); botão Excluir com `DialogConfirmacao` (apenas no modo edição); KeyboardAvoidingView + ScrollView

**Checkpoint**: CRUD completo. Criar tarefa só com título usa prioridade Média. Criar tarefa completa. Editar e salvar. Excluir com confirmação. Cancelar descarta. Estado vazio exibido quando sem tarefas.

---

## Phase 6: User Story 4 — Controlar Status das Tarefas (Priority: P2)

**Goal**: O usuário consegue marcar tarefas como concluídas e desfazer a ação, com feedback visual imediato (título riscado, opacidade reduzida).

**Independent Test**: Com ao menos uma tarefa criada: tocar no indicador de status → tarefa aparece riscada. Tocar novamente → volta ao estado normal. (Cenário 4 do quickstart.md)

### Implementação — User Story 4

- [x] T045 [US4] Estender `src/servicos/tarefasServico.ts` com `alternarStatus(id: number, statusAtual: StatusTipo): Promise<Resultado<Tarefa>>` — inverte o status (`pendente` ↔ `concluida`) e persiste via `alternarStatusTarefa`
- [x] T046 [US4] Estender `src/contextos/TarefasContexto.tsx` com função `alternarStatus(id: number): Promise<Resultado<void>>` — atualiza a tarefa no array de estado sem recarregar tudo do banco
- [x] T047 [US4] Atualizar `src/componentes/tarefas/CardTarefa.tsx` — indicador de status interativo: toque chama `aoAlternarStatus`; tarefa com `status === 'concluida'` exibe título com `textDecorationLine: 'line-through'`
- [x] T048 [US4] Atualizar `app/(app)/tarefas/index.tsx` — conectar `aoAlternarStatus` do CardTarefa ao `alternarStatus` do hook

**Checkpoint**: Marcar tarefa como concluída exibe título riscado imediatamente. Desmarcar restaura o visual. Alteração persiste se o app for fechado e reaberto.

---

## Phase 7: User Story 5 — Filtrar e Buscar Tarefas (Priority: P2)

**Goal**: O usuário consegue filtrar tarefas por status (Todas / Pendentes / Concluídas) e buscar por título de forma instantânea.

**Independent Test**: Com mix de tarefas pendentes e concluídas: testar cada aba de filtro, buscar por termo parcial, busca case-insensitive, resultado vazio, limpar busca. (Cenários 5 e 6 do quickstart.md)

### Implementação — User Story 5

- [x] T049 [US5] Estender `src/hooks/usarTarefas.ts` com estado `filtroAtivo: FiltroTipo` (padrão `'todas'`) e `termoBusca: string` (padrão `''`); derivar `tarefasFiltradas: Tarefa[]` aplicando filtro de status e busca case-insensitive sobre `titulo` em memória (sem nova query ao banco)
- [x] T050 [US5] Estender `src/hooks/usarTarefas.ts` com funções expostas: `definirFiltro(f: FiltroTipo): void` e `definirBusca(termo: string): void`
- [x] T051 [US5] Atualizar `app/(app)/tarefas/index.tsx` — adicionar abas de filtro (Todas / Pendentes / Concluídas) com destaque visual na aba ativa; usar `tarefasFiltradas` do hook em vez de `tarefas`; exibir `TelaVazia` com mensagem "Nenhuma tarefa encontrada" quando `tarefasFiltradas` está vazio mas `tarefas` não está (RF-030)
- [x] T052 [US5] Atualizar `app/(app)/tarefas/index.tsx` — adicionar campo de busca com ícone de lupa acima das abas; chama `definirBusca` a cada mudança de texto; botão de limpar quando há texto
- [x] T053 [US5] Adicionar `KeyboardAvoidingView` (`behavior: Platform.OS === 'ios' ? 'padding' : 'height'`) em todas as telas que contêm formulários: `login.tsx`, `criar-conta.tsx`, `[id].tsx`

**Checkpoint**: Todos os 6 cenários do quickstart.md passam. Filtros atualizam a lista sem reload. Busca insensível a maiúsculas/minúsculas. Ao limpar a busca o filtro de aba é mantido.

---

## Phase 8: Polimento Visual e Configuração Final

**Objetivo**: Identidade visual Prioriza aplicada, ícone e splash screen configurados, validação final em dispositivos.

- [x] T054 [P] Criar `assets/images/icon.png` (1024×1024px) — fundo verde musgo `#5C7A4E`, letra "P" estilizada em creme `#F5F0E4` — gerado via `node scripts/generate-assets.js`
- [x] T055 [P] Criar `assets/images/splash.png` e `assets/images/adaptive-icon.png` — fundo creme com círculo e "P" em verde musgo — gerado via `node scripts/generate-assets.js`
- [x] T056 Atualizar `app.json` — `name: "Prioriza"`, `slug: "prioriza"`, `icon`, `splash` (fundo `#F5F0E4`), `scheme: "prioriza"`, `android.adaptiveIcon`, `ios.supportsTablet: false`
- [x] T057 [P] Revisar espaçamentos e tipografia Inter em todas as telas — todos os valores vêm de `src/constantes/`, sem números mágicos hardcoded
- [x] T058 [P] Borda colorida lateral nos cards de tarefa em `CardTarefa.tsx` — Baixa: verde claro, Média: âmbar, Alta: terracota (largura 4px, `borderLeftWidth`) — implementada via `corBordaPrioridade` map
- [ ] T059 Executar todos os 6 cenários do `quickstart.md` em iOS (simulador ou dispositivo físico) — registrar qualquer falha
- [ ] T060 Executar todos os 6 cenários do `quickstart.md` em Android (emulador ou dispositivo físico) ��� corrigir diferenças de layout iOS vs Android

**Checkpoint Final**: App visualmente coerente com identidade Prioriza. Todos os 31 requisitos funcionais da spec.md verificados. App pronto para apresentação em 17/06/2026.

---

## Dependencies & Execution Order

### Dependências entre Fases

```
Phase 1 (Setup)
    ↓ BLOQUEIA TUDO
Phase 2 (Banco de Dados)
    ↓ BLOQUEIA TODAS AS USER STORIES
Phase 3 (US1 — Criação de Conta)  → checkpoint: criar conta funciona
    ↓
Phase 4 (US2 — Login)             → checkpoint: login + sessão persiste
    ↓
Phase 5 (US3 — Gerenciar Tarefas) → checkpoint: CRUD completo
    ↓
Phase 6 (US4 — Status)            → checkpoint: marcar/desmarcar funciona
    ↓
Phase 7 (US5 — Filtro e Busca)    → checkpoint: todos os cenários do quickstart
    ↓
Phase 8 (Polimento + Validação Final)
    ↓
Apresentação 17/06/2026
```

### Dependências entre User Stories

| Story | Depende de | Motivo |
|---|---|---|
| US1 Criar Conta | Phase 2 (banco) | Precisa de `usuariosConsultas` e `tarefasConsultas` configuradas |
| US2 Login | US1 | Reutiliza `autenticacaoServico`, `AutenticacaoContexto` e componentes de formulário |
| US3 Gerenciar Tarefas | US2 | Precisa de `usuarioAtual` da sessão para vincular tarefas ao usuário |
| US4 Status | US3 | Estende serviço e contexto de tarefas já criados |
| US5 Filtro/Busca | US3 | Estende hook de tarefas com estado derivado |

### Dependências Internas por Phase

**Phase 3 (US1)**:
- T021 → (requer T019: `usuariosConsultas`)
- T022 → (requer T021: `autenticacaoServico.criarConta`)
- T023 → (requer T022: `AutenticacaoContexto`)
- T027 → (requer T022, T024, T025: contexto + componentes)
- T028 → (requer T022: `usarAutenticacao`)

**Phase 4 (US2)**:
- T029 → (requer T021: base do `autenticacaoServico`)
- T030 → (requer T029: `autenticar`)
- T031 → (requer T030, T024, T025: contexto completo + componentes)
- T032 → (requer T030: sessão SecureStore)
- T033 → (requer T030: função `sair`)

**Phase 5 (US3)**:
- T034 → (requer T020: `tarefasConsultas`)
- T035 → (requer T034: `tarefasServico`)
- T036 → (requer T035: `TarefasContexto`)
- T042 → (requer T037, T038: `BadgePrioridade`, `SeletorPrioridade`)
- T043 → (requer T035, T036, T039, T042: contexto + componentes)
- T044 → (requer T035, T036, T040, T041, T042: contexto + todos os componentes)

**Phase 6 (US4)**:
- T045 → (requer T020: `alternarStatusTarefa` na consulta)
- T046 → (requer T045: `alternarStatus` no serviço)
- T047 → (requer T046: `alternarStatus` no contexto)
- T048 → (requer T047: `CardTarefa` atualizado)

**Phase 7 (US5)**:
- T049, T050 → (requer T036: `usarTarefas` base)
- T051, T052 → (requer T049, T050: lógica de filtro/busca)
- T053 → independente, pode ser feito a qualquer momento após Phase 3

---

### Oportunidades de Paralelismo

**Phase 1** — Tasks paralelas entre si: T004, T005, T007, T008, T009, T010, T011, T012, T013, T014
```
Paralelo: T004 + T005 + T007 + T008 + T009 + T010 + T011 + T012 + T013 + T014
Sequencial: T001 → T002 → T003 → T006 → T015 (após T004+T005)
```

**Phase 2** — Tasks paralelas entre si após T016 e T017:
```
Paralelo: T019 + T020 (após T016+T017+T018)
```

**Phase 3** — Tasks paralelas entre si:
```
Paralelo: T024 + T025 (componentes independentes)
```

**Phase 5** — Tasks paralelas entre si:
```
Paralelo: T037 + T038 + T039 + T040 + T041 (componentes independentes)
```

**Phase 8** — Tasks paralelas entre si:
```
Paralelo: T054 + T055 + T057 + T058
```

---

## Implementation Strategy

### MVP First (Subset Mínimo para Apresentação)

Se o prazo apertar, priorizar nesta ordem:

1. ✅ Phase 1 + Phase 2 — sem isso nada funciona
2. ✅ Phase 3 (US1 Criar Conta) — entrada no app
3. ✅ Phase 4 (US2 Login) — acesso recorrente
4. ✅ Phase 5 (US3 CRUD Tarefas) — funcionalidade central
5. 🟡 Phase 6 (US4 Status) — valor agregado, curto prazo
6. 🟡 Phase 7 (US5 Filtro/Busca) — usabilidade
7. 🟠 Phase 8 (Polimento) — necessário para apresentação, mas pode ser simplificado

**Corte de emergência**: Se faltar tempo, SeletorData pode ser simplificado para campo de texto temporariamente (reduz T041 para trivial).

### Entrega Incremental (Cronograma dos 8 dias)

| Dia | Data | Fases | Entregável |
|---|---|---|---|
| 1 | 09/06 | Phase 1 | Projeto rodando no Expo Go |
| 2 | 10/06 | Phase 2 | Banco inicializando, queries validadas |
| 3 | 11/06 | Phase 3 | Criar conta com validações |
| 4 | 12/06 | Phase 4 | Login + sessão persistida |
| 5 | 13/06 | Phase 5 (T034–T042) | CRUD de tarefas + componentes |
| 6 | 14/06 | Phase 5 (T043–T044) + Phase 6 | Telas de tarefas + marcar concluída |
| 7 | 15/06 | Phase 7 + Phase 8 (T054–T058) | Filtros, busca, polimento visual |
| 8 | 16/06 | Phase 8 (T059–T060) | Testes em iOS e Android, buffer |
| — | 17/06 | — | Apresentação |

---

## Notes

- `[P]` = arquivos distintos, sem dependência de task incompleta — pode executar em paralelo
- `[Story]` mapeia cada task para a User Story correspondente da spec.md
- Cada User Story é independentemente testável via os cenários do `quickstart.md`
- Commitar após cada checkpoint de fase
- Parar e validar a cada checkpoint antes de avançar para a próxima fase
- Não implementar features fora do escopo definido na spec.md e na constituição
- Consultar `contracts/tipos.md` para assinaturas exatas de serviços e contextos
- Consultar `contracts/banco.md` para DDL e queries SQL exatas
- Nunca usar `any` em TypeScript — violação da constituição
- Nunca hardcodar cores ou fontes — sempre importar de `src/constantes/`
