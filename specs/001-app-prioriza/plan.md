# Implementation Plan: Prioriza — MVP Completo

**Branch**: `001-app-prioriza` | **Data**: 2026-06-09 | **Spec**: [spec.md](spec.md)

**Prazo final**: 17/06/2026 (8 dias úteis a partir de hoje)

---

## Summary

Aplicativo mobile To Do exclusivamente offline chamado **Prioriza**, desenvolvido com React Native + Expo Managed Workflow. O app implementa autenticação local completa (sem backend), CRUD de tarefas com prioridade em 3 níveis, filtros por status e busca por título — tudo persistido via SQLite no dispositivo. A sessão é mantida entre encerramentos do app via armazenamento seguro local.

Arquitetura em camadas: `Tela → Hook → Contexto → Serviço → Banco (consultas) → SQLite`. Identidade visual em verde musgo e creme, tipografia Inter.

---

## Technical Context

**Linguagem/Versão**: TypeScript 5+ com `strict: true`

**Framework Mobile**: React Native via Expo SDK 52 (Managed Workflow)

**Navegação**: expo-router v4 (file-based routing, grupos `(auth)` e `(app)`)

**Persistência**: expo-sqlite v15 — API totalmente assíncrona (`openDatabaseAsync`, `runAsync`, `getFirstAsync`, `getAllAsync`)

**Autenticação**: Local — expo-crypto (SHA-256) para hash de senha, expo-secure-store para persistência de sessão

**Formulários**: react-hook-form v7

**Datas**: dayjs v1 + @react-native-community/datetimepicker

**Tipografia**: Inter via @expo-google-fonts/inter + expo-splash-screen para anti-FOUC

**Estado Global**: Context API + useReducer — sem biblioteca externa

**Estilização**: StyleSheet nativo — sem NativeWind ou styled-components

**Plataforma alvo**: iOS 13+ e Android 8+

**Ambiente de execução**: Expo Go durante desenvolvimento

**Performance**: Transições de filtro/busca < 0,5s; inicialização < 2s

**Constraints**: 100% offline; sem backend; sem notificações; 8 dias de prazo

**Escopo**: 32 arquivos TypeScript/TSX, 4 telas, 2 módulos (auth + tarefas)

---

## Constitution Check

*GATE: Verificação contra `.specify/memory/constitution.md` — deve passar antes de iniciar implementação.*

| Regra da Constituição | Status | Observação |
|---|---|---|
| React Native + Expo Managed — sem ejeção | Aprovado | Template `blank-typescript` + Managed Workflow |
| expo-router para navegação | Aprovado | Grupos `(auth)` e `(app)` com file-based routing |
| expo-sqlite para persistência relacional | Aprovado | Schema: tabelas `usuarios` + `tarefas` |
| expo-crypto para hash — sem MD5/SHA1/texto puro | Aprovado | SHA-256 via `digestStringAsync` |
| AsyncStorage proibido para dados relacionais | Aprovado | SecureStore usado apenas para `user_id` de sessão |
| expo-notifications proibido | Aprovado | Não está na lista de dependências |
| firebase/supabase/axios/fetch externo proibido | Aprovado | App 100% offline — zero chamadas de rede |
| redux/mobx/jotai/recoil proibidos | Aprovado | Context API + useReducer — sem lib externa |
| styled-components/nativewind/tamagui proibidos | Aprovado | StyleSheet nativo em todos os componentes |
| TypeScript `strict: true` | Aprovado | Configurado no `tsconfig.json` |
| Proibido `any` | Aprovado | Todos os tipos explícitos via interfaces e types |
| Cores/fontes de `src/constantes/` — sem hardcode | Aprovado | `cores.ts`, `tipografia.ts`, `espacamentos.ts` obrigatórios |
| Lógica de negócio fora das telas | Aprovado | Telas: composição + chamada de hooks |
| Nomenclatura em português | Aprovado | camelCase PT para vars/funções; PascalCase PT para componentes |
| Prefixo `usar` em custom hooks | Aprovado | `usarAutenticacao`, `usarTarefas` |
| Default export apenas em telas (Expo Router) | Aprovado | Componentes reutilizáveis com named export |
| Retorno `Resultado<T>` em serviços | Aprovado | Definido em `src/tipos/Resultado.ts` |
| Senhas nunca em texto puro | Aprovado | Hash gerado antes de qualquer persistência |

**GATE: Aprovado. Nenhuma violação identificada.**

---

## Project Structure

### Documentação (este feature)

```text
specs/001-app-prioriza/
├── plan.md              ← Este arquivo
├── spec.md              ← Especificação funcional (31 requisitos EARS)
├── research.md          ← Decisões técnicas fundamentadas (8 decisões)
├── data-model.md        ← Entidades, interfaces TypeScript, transições de estado
├── quickstart.md        ← 6 cenários de validação end-to-end
├── contracts/
│   ├── tipos.md         ← Contratos de serviço, contexto, componente e rota
│   └── banco.md         ← DDL SQLite + queries principais
├── checklists/
│   └── requirements.md  ← Checklist de qualidade (31 RFs rastreados)
└── tasks.md             ← (gerado por /speckit-tasks — próxima etapa)
```

### Código Fonte — Todos os Arquivos Afetados

```text
/
├── app.json                                   → Nome "Prioriza", ícone, splash, scheme, cor status bar
├── tsconfig.json                              → strict:true, baseUrl:., paths @/* → src/*
├── babel.config.js                            → expo-router/babel preset
├── package.json                               → todas as dependências
│
├── app/                                       → Expo Router: SOMENTE telas e layouts
│   ├── _layout.tsx                            → Root: fontes Inter, init banco, providers globais, SplashScreen
│   ├── index.tsx                              → Redirect: autenticado → /tarefas, não → /login
│   ├── (auth)/
│   │   ├── _layout.tsx                        → Stack sem header para grupo auth
│   │   ├── login.tsx                          → Tela de Login
│   │   └── criar-conta.tsx                    → Tela de Criar Conta
│   └── (app)/
│       ├── _layout.tsx                        → Stack com header "Prioriza" + botão logout
│       └── tarefas/
│           ├── index.tsx                      → Lista de Tarefas (FAB, filtros, busca)
│           └── [id].tsx                       → Criar (id='nova') / Editar tarefa existente
│
├── src/
│   ├── tipos/
│   │   ├── Usuario.ts                         → interfaces: Usuario, NovoUsuario, UsuarioSessao
│   │   ├── Tarefa.ts                          → interfaces: Tarefa, NovaTarefa, TarefaEditada + PrioridadeTipo, StatusTipo, FiltroTipo
│   │   └── Resultado.ts                       → type Resultado<T>
│   │
│   ├── banco/
│   │   ├── conexao.ts                         → singleton openDatabaseAsync (uma conexão para o app inteiro)
│   │   ├── schema.ts                          → CREATE TABLE IF NOT EXISTS + índices (idempotente)
│   │   └── consultas/
│   │       ├── usuariosConsultas.ts           → inserirUsuario(dados), buscarPorEmail(email)
│   │       └── tarefasConsultas.ts            → inserir, buscarPorUsuario, buscarPorTitulo, atualizar, excluir, alternarStatus
│   │
│   ├── servicos/
│   │   ├── autenticacaoServico.ts             → criarConta(NovoUsuario), autenticar(email, senha)
│   │   └── tarefasServico.ts                  → criarTarefa, alterarTarefa, excluirTarefa, alternarStatus, buscarTarefasDoUsuario
│   │
│   ├── contextos/
│   │   ├── AutenticacaoContexto.tsx           → Provider + Context: usuarioAtual, entrar, sair, criarConta, carregando
│   │   └── TarefasContexto.tsx                → Provider + Context: tarefas[], CRUD, recarregarTarefas, carregando, erro
│   │
│   ├── hooks/
│   │   ├── usarAutenticacao.ts                → consume AutenticacaoContexto (guard de acesso)
│   │   └── usarTarefas.ts                     → consume TarefasContexto + filtro/busca local em memória
│   │
│   ├── componentes/
│   │   ├── botoes/
│   │   │   └── BotaoPrimario.tsx              → variantes: primario | secundario | destrutivo; estado carregando
│   │   ├── formularios/
│   │   │   ├── CampoTexto.tsx                 → TextInput + label flutuante + mensagem de erro inline
│   │   │   └── SeletorData.tsx                → DateTimePicker multiplataforma (iOS spinner / Android dialog) em Modal
│   │   ├── tarefas/
│   │   │   ├── CardTarefa.tsx                 → card: indicador status, título (riscado se concluída), badge prioridade, data
│   │   │   ├── BadgePrioridade.tsx            → pílula colorida por prioridade (baixa/média/alta)
│   │   │   └── SeletorPrioridade.tsx          → radio group inline com 3 opções
│   │   └── comuns/
│   │       ├── TelaVazia.tsx                  → estado vazio com mensagem principal e submensagem
│   │       └── DialogConfirmacao.tsx          → modal de confirmação para ação destrutiva (exclusão)
│   │
│   ├── constantes/
│   │   ├── cores.ts                           → paleta completa: musgo (#5C7A4E e variações), creme (#F5F0E4 e variações), prioridades, feedback
│   │   ├── tipografia.ts                      → tamanhos (12/14/16/18/22/28), pesos, família 'Inter'
│   │   └── espacamentos.ts                    → escala: 4, 8, 12, 16, 24, 32, 48
│   │
│   └── utils/
│       ├── validacoes.ts                      → validarEmail(regex), validarSenha(tamanho+complexidade), validarNome
│       └── formatadores.ts                    → formatarData(dayjs), formatarPrioridade(label PT-BR)
│
└── assets/
    ├── images/
    │   ├── icon.png                           → Ícone app 1024x1024 (verde musgo, "P" estilizado)
    │   ├── splash.png                         → Splash 2048x2048 (fundo creme, logo Prioriza)
    │   └── adaptive-icon.png                  → Ícone adaptativo Android
    └── (fonts são carregadas via @expo-google-fonts, não via assets)
```

**Total**: 32 arquivos TypeScript/TSX + 3 assets

---

## Riscos Identificados (incluindo novos, não presentes na spec)

Os riscos marcados com ⚠️ são novos — não constavam na especificação funcional.

### ⚠️ RISCO-01 — API assíncrona do expo-sqlite (Severidade: ALTA)

**Problema**: Expo SDK 52+ usa expo-sqlite v14+ com API completamente assíncrona. A API síncrona (`openDatabase`, `transaction`) está deprecated e não funciona. Qualquer import ou chamada síncrona causa crash silencioso em runtime, sem mensagem de erro clara.

**Mitigação**: `src/banco/conexao.ts` é a única fonte de conexão no projeto. Toda a camada de banco usa exclusivamente `openDatabaseAsync`, `runAsync`, `getFirstAsync`, `getAllAsync`. Testado isoladamente na Fase 2 antes de qualquer UI.

---

### ⚠️ RISCO-02 — Seletor de data inexistente no core do React Native (Severidade: ALTA)

**Problema**: A spec define "Data de Vencimento" como campo opcional de tarefa, mas React Native não possui DatePicker nativo. `@react-native-community/datetimepicker` é obrigatório e tem comportamento diferente entre iOS (spinner inline) e Android (dialog modal).

**Mitigação**: Componente `SeletorData.tsx` encapsula `Platform.OS` e exibe o picker em Modal, unificando a UX. Planejado na Fase 4 com tempo específico. Fallback de emergência: campo de texto se houver bloqueio.

---

### ⚠️ RISCO-03 — Race condition na inicialização do banco (Severidade: ALTA)

**Problema**: `openDatabaseAsync` é async. Se qualquer tela renderizar antes da inicialização completar, qualquer query falha com "database not open". Não há proteção automática do Expo Router para este caso.

**Mitigação**: `app/_layout.tsx` implementa guard com estado `inicializado: boolean`. Nenhuma rota renderiza até `inicializarBanco()` completar. SplashScreen mantida visível durante a inicialização.

---

### ⚠️ RISCO-04 — FOUC de tipografia Inter (Severidade: MÉDIA)

**Problema**: Fontes Inter são carregadas assincronamente via `useFonts`. Sem tratamento, o app renderiza com fonte padrão do sistema por 1-2 frames antes de mudar (Flash of Unstyled Content) — visível e antiestético em apresentação.

**Mitigação**: `SplashScreen.preventAutoHideAsync()` no `_layout.tsx` raiz mantém a splash screen até `useFonts()` retornar `true`, então `SplashScreen.hideAsync()` é chamado.

---

### ⚠️ RISCO-05 — Alias `@/` não resolvido pelo Metro (Severidade: MÉDIA)

**Problema**: A constituição define imports com `@/constantes/cores`. Se o alias não estiver configurado em `tsconfig.json` (paths) e no `babel.config.js`, todos os imports falham em runtime com "module not found".

**Mitigação**: Configuração verificada e testada na Fase 1 com um import de teste antes de criar qualquer arquivo em `src/`. Erro detectado cedo, quando nenhum arquivo depende do alias ainda.

---

### ⚠️ RISCO-06 — Teclado cobre formulários em iOS (Severidade: MÉDIA)

**Problema**: Em iOS, o teclado virtual sobe sem deslocar o conteúdo. Campos inferiores dos formulários de Login, Criar Conta e Criar Tarefa ficam ocultos.

**Mitigação**: Todos os formulários envolvidos em `KeyboardAvoidingView` (`behavior="padding"` iOS / `"height"` Android) + `ScrollView`. Aplicado em todas as 4 telas com formulário.

---

### ⚠️ RISCO-07 — Prazo de 8 dias com 32 arquivos (Severidade: MÉDIA)

**Problema**: Volume de código (32 arquivos) em 8 dias é apertado. Bugs de integração entre banco, autenticação e navegação podem consumir tempo não planejado.

**Mitigação**: Cronograma prioriza funcionalidade sobre polimento. Setup e banco nos dias 1-2 antes de qualquer tela. Dia 8 reservado como buffer de testes e correções.

---

### ⚠️ RISCO-08 — expo-secure-store em simulador vs dispositivo físico (Severidade: BAIXA)

**Problema**: `expo-secure-store` usa Keychain (iOS) e Keystore (Android). Em simuladores, o comportamento pode diferir do dispositivo físico — a sessão pode não persistir corretamente.

**Mitigação**: Testar persistência de sessão em dispositivo físico durante a Fase 3. Fallback documentado: AsyncStorage com `user_id` (aceitável para apresentação se SecureStore falhar no simulador).

---

### Risco da Spec — Prazo de apresentação (Severidade: ALTA — já conhecida)

**Problema**: 17/06 é data fixa e não negociável.

**Mitigação**: MVP enxuto bem definido. Nenhuma feature fora do escopo é implementada. Dia 8 é inteiramente de buffer e testes.

---

## Fases de Implementação

### Fase 1 — Setup e Fundação (Dia 1: 09/06)

**Objetivo**: Projeto rodando no Expo Go com estrutura de pastas, constantes visuais, e banco inicializando.

| Tarefa | Arquivo(s) |
|---|---|
| `npx create-expo-app prioriza --template blank-typescript` | `package.json`, `app.json` |
| Instalar todas as dependências | `package.json` |
| Configurar `tsconfig.json` (`strict`, `paths @/*`) | `tsconfig.json` |
| Configurar `babel.config.js` (expo-router/babel) | `babel.config.js` |
| `SplashScreen.preventAutoHideAsync()` + `useFonts` Inter | `app/_layout.tsx` |
| Criar constantes de design (cores, tipografia, espaçamentos) | `src/constantes/` |
| Definir tipos TypeScript (Usuario, Tarefa, Resultado) | `src/tipos/` |
| Testar import `@/constantes/cores` (validar alias) | — |

**Critério**: `npx expo start` abre no Expo Go, exibe splash e tela em branco sem erros.

---

### Fase 2 — Banco de Dados (Dia 2: 10/06)

**Objetivo**: SQLite inicializando, schema criado, queries testadas via console antes de qualquer UI.

| Tarefa | Arquivo(s) |
|---|---|
| Singleton de conexão async | `src/banco/conexao.ts` |
| Schema idempotente (CREATE IF NOT EXISTS + índices) | `src/banco/schema.ts` |
| Guard de inicialização no layout raiz | `app/_layout.tsx` |
| Consultas de usuários (`inserirUsuario`, `buscarPorEmail`) | `src/banco/consultas/usuariosConsultas.ts` |
| Consultas de tarefas (CRUD + busca por título) | `src/banco/consultas/tarefasConsultas.ts` |

**Critério**: Banco inicia sem erro. Insert + select de tarefa confirmados por log. Schema verificado.

---

### Fase 3 — Autenticação (Dias 3-4: 11-12/06)

**Objetivo**: Fluxo de criar conta e login completo, com sessão persistida.

| Tarefa | Arquivo(s) |
|---|---|
| `autenticacaoServico` (hash + validações + Resultado\<T\>) | `src/servicos/autenticacaoServico.ts` |
| `AutenticacaoContexto` + Provider | `src/contextos/AutenticacaoContexto.tsx` |
| `usarAutenticacao` hook | `src/hooks/usarAutenticacao.ts` |
| `BotaoPrimario` (3 variantes) | `src/componentes/botoes/BotaoPrimario.tsx` |
| `CampoTexto` (label + erro inline) | `src/componentes/formularios/CampoTexto.tsx` |
| Tela de Login (react-hook-form + KeyboardAvoidingView) | `app/(auth)/login.tsx` |
| Tela de Criar Conta (react-hook-form + validações) | `app/(auth)/criar-conta.tsx` |
| Redirect `index.tsx` + layouts `(auth)` e `(app)` | `app/index.tsx`, `app/(auth)/_layout.tsx`, `app/(app)/_layout.tsx` |
| Persistência de sessão via SecureStore | `src/contextos/AutenticacaoContexto.tsx` |

**Critério**: Criar conta → login → sessão persiste ao fechar e reabrir. Todas as validações funcionam inline.

---

### Fase 4 — CRUD de Tarefas (Dias 4-5: 12-13/06)

**Objetivo**: Criar, visualizar, editar, excluir e marcar tarefas como concluídas.

| Tarefa | Arquivo(s) |
|---|---|
| `tarefasServico` (CRUD completo + Resultado\<T\>) | `src/servicos/tarefasServico.ts` |
| `TarefasContexto` + Provider | `src/contextos/TarefasContexto.tsx` |
| `usarTarefas` hook | `src/hooks/usarTarefas.ts` |
| `BadgePrioridade` e `SeletorPrioridade` | `src/componentes/tarefas/` |
| `CardTarefa` (status, badge, data, riscado) | `src/componentes/tarefas/CardTarefa.tsx` |
| `TelaVazia` e `DialogConfirmacao` | `src/componentes/comuns/` |
| `SeletorData` multiplataforma | `src/componentes/formularios/SeletorData.tsx` |
| `formatadores.ts` e `validacoes.ts` | `src/utils/` |
| Tela Lista de Tarefas (FlatList + FAB) | `app/(app)/tarefas/index.tsx` |
| Tela Criar/Editar Tarefa (react-hook-form) | `app/(app)/tarefas/[id].tsx` |

**Critério**: CRUD completo. Marcar concluída com feedback visual. Exclusão com confirmação. Estado vazio exibido.

---

### Fase 5 — Filtro e Busca (Dia 6: 14/06)

**Objetivo**: Abas de filtro e campo de busca por título funcionando.

| Tarefa | Arquivo(s) |
|---|---|
| Lógica de filtro em memória (Todas/Pendentes/Concluídas) | `src/hooks/usarTarefas.ts` |
| Busca por título case-insensitive | `src/hooks/usarTarefas.ts` |
| Abas de filtro na UI | `app/(app)/tarefas/index.tsx` |
| Campo de busca na UI | `app/(app)/tarefas/index.tsx` |
| `KeyboardAvoidingView` em todas as telas de formulário | múltiplos |

**Critério**: Todos os cenários 5 e 6 do `quickstart.md` passam.

---

### Fase 6 — Polimento Visual (Dia 7: 15/06)

**Objetivo**: Identidade visual aplicada, ícone e splash configurados.

| Tarefa | Arquivo(s) |
|---|---|
| Substituir `icon.png` e `splash.png` | `assets/images/` |
| Configurar `app.json` (nome, ícone, scheme, status bar) | `app.json` |
| Revisar tipografia Inter e espaçamentos | múltiplos |
| Aplicar borda colorida lateral nos cards por prioridade | `CardTarefa.tsx` |

**Critério**: App visualmente coerente com a identidade Prioriza (verde musgo + creme).

---

### Fase 7 — Testes e Buffer (Dia 8: 16/06)

**Objetivo**: Validação completa em iOS e Android. Buffer para imprevistos.

| Tarefa |
|---|
| Executar todos os 6 cenários do `quickstart.md` |
| Testar em dispositivo iOS (físico preferencialmente) |
| Testar em dispositivo Android (físico preferencialmente) |
| Corrigir bugs de layout iOS vs Android |
| Buffer para imprevistos |

**17/06**: Apresentação. Nenhuma alteração de código após início do dia.

---

## Dependências entre Fases

```
Fase 1 (Setup)
    ↓
Fase 2 (Banco)
    ↓
Fase 3 (Autenticação)
    ↓
Fase 4 (CRUD de Tarefas)
    ↓
Fase 5 (Filtro e Busca)
    ↓
Fase 6 (Polimento Visual)
    ↓
Fase 7 (Testes e Buffer)
    ↓
Apresentação (17/06)
```

Cada fase depende da anterior — nenhum paralelismo intencional.
