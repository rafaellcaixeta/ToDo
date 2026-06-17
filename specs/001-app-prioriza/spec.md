# Feature Specification: Prioriza — MVP Completo

**Feature Branch**: `001-app-prioriza`

**Created**: 2026-06-08

**Status**: Draft

**Input**: Aplicativo mobile To Do chamado "Prioriza" em React Native + Expo Managed Workflow.

---

## User Scenarios & Testing *(mandatory)*

### User Story 1 — Criação de Conta (Priority: P1)

O usuário novo acessa o aplicativo pela primeira vez e precisa criar uma conta para começar a usar o Prioriza. Ele informa nome, e-mail e senha; o sistema valida as informações e cria a conta localmente no dispositivo.

**Why this priority**: Sem conta, nenhuma funcionalidade do app é acessível. É o ponto de entrada obrigatório para todos os outros fluxos.

**Independent Test**: Pode ser testado isoladamente abrindo o app pela primeira vez e completando o fluxo de criação de conta até chegar na tela de Lista de Tarefas.

**Acceptance Scenarios**:

1. **Dado que** o usuário está na tela de Criar Conta e preenche nome, e-mail válido e senha com no mínimo 6 caracteres contendo letras e números, **quando** confirma a senha identicamente e toca em "Criar Conta", **então** o sistema cria a conta, autentica o usuário automaticamente e exibe a tela de Lista de Tarefas.

2. **Dado que** o usuário está na tela de Criar Conta e insere um e-mail já cadastrado no dispositivo, **quando** toca em "Criar Conta", **então** o sistema exibe a mensagem "Este e-mail já está sendo utilizado" no campo de e-mail sem navegar para outra tela.

3. **Dado que** o usuário está na tela de Criar Conta e insere uma senha com menos de 6 caracteres, **quando** toca em "Criar Conta", **então** o sistema exibe "A senha deve ter no mínimo 6 caracteres" no campo de senha.

4. **Dado que** o usuário está na tela de Criar Conta e insere uma senha que não contém letra e número simultaneamente, **quando** toca em "Criar Conta", **então** o sistema exibe "A senha deve conter pelo menos uma letra e um número" no campo de senha.

5. **Dado que** os campos "Senha" e "Confirmar Senha" contêm valores diferentes, **quando** o usuário toca em "Criar Conta", **então** o sistema exibe "As senhas não coincidem" no campo de confirmação.

6. **Dado que** o usuário insere um e-mail em formato inválido (sem "@" ou sem domínio), **quando** toca em "Criar Conta", **então** o sistema exibe "Informe um e-mail válido" no campo de e-mail.

7. **Dado que** o usuário deixa o campo "Nome" em branco, **quando** toca em "Criar Conta", **então** o sistema exibe "O nome é obrigatório" no campo de nome.

---

### User Story 2 — Login (Priority: P1)

O usuário que já possui conta acessa o aplicativo, informa e-mail e senha, e o sistema valida as credenciais localmente para conceder acesso.

**Why this priority**: O login é o ponto de acesso de todos os usuários recorrentes. Sem ele, nenhuma sessão pode ser estabelecida após o fechamento do app.

**Independent Test**: Pode ser testado criando primeiro uma conta e em seguida realizando login com as mesmas credenciais.

**Acceptance Scenarios**:

1. **Dado que** o usuário está na tela de Login e insere e-mail e senha correspondentes a uma conta existente, **quando** toca em "Entrar", **então** o sistema autentica o usuário e exibe a tela de Lista de Tarefas.

2. **Dado que** o usuário está na tela de Login e insere e-mail correto mas senha incorreta, **quando** toca em "Entrar", **então** o sistema exibe "E-mail ou senha incorretos" sem indicar qual campo está errado.

3. **Dado que** o usuário está na tela de Login e insere e-mail não cadastrado no dispositivo, **quando** toca em "Entrar", **então** o sistema exibe "E-mail ou senha incorretos".

4. **Dado que** o usuário está na tela de Login e deixa o campo de e-mail ou senha em branco, **quando** toca em "Entrar", **então** o sistema exibe "Campo obrigatório" no campo vazio e não realiza a autenticação.

5. **Dado que** o usuário está autenticado e fecha o aplicativo, **quando** reabre o aplicativo, **então** o sistema mantém a sessão ativa e exibe diretamente a tela de Lista de Tarefas sem solicitar novo login.

---

### User Story 3 — Gerenciar Tarefas (Priority: P1)

O usuário autenticado cria, edita e exclui tarefas do dia a dia. Cada tarefa possui título obrigatório, descrição opcional, data de vencimento opcional e nível de prioridade.

**Why this priority**: Esta é a funcionalidade central do aplicativo. Sem CRUD de tarefas o app não entrega valor.

**Independent Test**: Pode ser testado criando uma tarefa completa, editando-a e depois excluindo-a, verificando que a lista reflete cada mudança.

**Acceptance Scenarios**:

1. **Dado que** o usuário está na tela de Lista de Tarefas, **quando** toca no botão "+" (ação flutuante), **então** o sistema exibe a tela de Criar Tarefa com os campos: Título (obrigatório), Descrição (opcional), Data de Vencimento (opcional) e Prioridade (padrão "Média").

2. **Dado que** o usuário está na tela de Criar Tarefa e preenche apenas o título, **quando** toca em "Salvar", **então** o sistema cria a tarefa com prioridade "Média" por padrão e a exibe no topo da lista de tarefas pendentes.

3. **Dado que** o usuário está na tela de Criar Tarefa e deixa o campo Título em branco, **quando** toca em "Salvar", **então** o sistema exibe "O título é obrigatório" e não cria a tarefa.

4. **Dado que** o usuário toca em um card de tarefa na lista, **quando** o card é selecionado, **então** o sistema exibe a tela de Editar Tarefa com todos os campos preenchidos com os dados atuais da tarefa.

5. **Dado que** o usuário está na tela de Editar Tarefa e altera qualquer campo, **quando** toca em "Salvar", **então** o sistema persiste as alterações e retorna à lista exibindo os dados atualizados.

6. **Dado que** o usuário está na tela de Editar Tarefa, **quando** toca em "Excluir" e confirma a ação no diálogo de confirmação, **então** o sistema remove a tarefa permanentemente e exibe a lista atualizada.

7. **Dado que** o usuário está na tela de Criar ou Editar Tarefa, **quando** toca em "Cancelar" ou no botão de voltar, **então** o sistema descarta todas as alterações não salvas e retorna à Lista de Tarefas.

---

### User Story 4 — Controlar Status das Tarefas (Priority: P2)

O usuário marca tarefas como concluídas para acompanhar o progresso do dia, e pode desfazer essa ação caso necessário.

**Why this priority**: Essencial para o propósito do app, mas depende do CRUD de tarefas (P1) estar implementado.

**Independent Test**: Pode ser testado com ao menos uma tarefa criada: marcar como concluída, verificar representação visual, depois desfazer e verificar retorno ao estado pendente.

**Acceptance Scenarios**:

1. **Dado que** existe uma tarefa pendente na lista, **quando** o usuário toca no indicador de status do card, **então** o sistema marca a tarefa como concluída, aplica linha sobre o título e reduz a opacidade do card.

2. **Dado que** existe uma tarefa concluída na lista, **quando** o usuário toca no indicador de status do card, **então** o sistema reverte a tarefa para pendente, remove a linha sobre o título e restaura a opacidade normal.

3. **Dado que** o usuário está visualizando a aba "Pendentes" e marca uma tarefa como concluída, **quando** a ação é confirmada, **então** o sistema remove o card da aba "Pendentes" imediatamente.

4. **Dado que** o usuário está visualizando a aba "Concluídas" e desmarca uma tarefa, **quando** a ação é confirmada, **então** o sistema remove o card da aba "Concluídas" imediatamente.

---

### User Story 5 — Filtrar e Buscar Tarefas (Priority: P2)

O usuário localiza tarefas específicas pelo título e visualiza subconjuntos da lista por status.

**Why this priority**: Melhora a usabilidade quando há muitas tarefas, mas depende do CRUD (P1) existir e ter dados.

**Independent Test**: Pode ser testado com ao menos 3 tarefas (mix de pendentes e concluídas): alternar entre abas e digitar termos na busca verificando os resultados.

**Acceptance Scenarios**:

1. **Dado que** o usuário está na tela de Lista de Tarefas, **quando** toca na aba "Pendentes", **então** o sistema exibe apenas tarefas com status pendente, ocultando as concluídas.

2. **Dado que** o usuário está na tela de Lista de Tarefas, **quando** toca na aba "Concluídas", **então** o sistema exibe apenas tarefas com status concluído, ocultando as pendentes.

3. **Dado que** o usuário está na tela de Lista de Tarefas, **quando** toca na aba "Todas", **então** o sistema exibe todas as tarefas do usuário autenticado independentemente do status.

4. **Dado que** o usuário está na tela de Lista de Tarefas, **quando** digita um termo no campo de busca, **então** o sistema exibe apenas as tarefas cujo título contém o termo digitado (sem distinção de maiúsculas/minúsculas).

5. **Dado que** o usuário realizou uma busca e nenhuma tarefa corresponde ao termo, **quando** a busca é processada, **então** o sistema exibe a mensagem "Nenhuma tarefa encontrada".

6. **Dado que** o usuário realizou uma busca com filtro ativo, **quando** limpa o campo de busca, **então** o sistema restaura a lista com o filtro de aba anteriormente selecionado.

---

### Edge Cases

- O que acontece quando o usuário abre o app sem conexão com a internet? → Todas as funcionalidades operam normalmente; o app é 100% offline.
- O que acontece quando não há nenhuma tarefa cadastrada? → A lista exibe "Você ainda não tem tarefas. Toque em + para começar."
- O que acontece quando a lista de tarefas ultrapassa o limite da tela? → A lista é rolável verticalmente sem perda de desempenho.
- O que acontece se o usuário fechar o app durante a criação de uma tarefa sem salvar? → As informações preenchidas são descartadas; nenhuma tarefa é criada parcialmente.
- O que acontece quando o usuário tenta criar conta ou fazer login offline? → Como toda a persistência é local, ambos os fluxos funcionam normalmente sem internet.

---

## Requirements *(mandatory)*

### Functional Requirements

#### Autenticação

- **RF-001**: Enquanto o usuário não está autenticado, o sistema deve exibir a tela de Login como ponto de entrada do aplicativo.
- **RF-002**: Quando o usuário toca em "Criar conta" na tela de Login, o sistema deve exibir a tela de Criar Conta.
- **RF-003**: Quando o usuário submete o formulário de Criar Conta com todos os campos válidos, o sistema deve criar a conta localmente, autenticar o usuário e navegar para a Lista de Tarefas.
- **RF-004**: Quando o usuário submete o formulário de Criar Conta com e-mail já registrado no dispositivo, o sistema deve exibir "Este e-mail já está sendo utilizado" e impedir a criação da conta.
- **RF-005**: Quando o usuário submete o formulário de Criar Conta com senha com menos de 6 caracteres, o sistema deve exibir "A senha deve ter no mínimo 6 caracteres".
- **RF-006**: Quando o usuário submete o formulário de Criar Conta com senha sem letra e número simultaneamente, o sistema deve exibir "A senha deve conter pelo menos uma letra e um número".
- **RF-007**: Quando os campos "Senha" e "Confirmar Senha" divergem no formulário de Criar Conta, o sistema deve exibir "As senhas não coincidem" no campo de confirmação.
- **RF-008**: Quando o usuário submete o formulário de Criar Conta com e-mail em formato inválido, o sistema deve exibir "Informe um e-mail válido".
- **RF-009**: Quando o usuário submete o formulário de Criar Conta com o campo "Nome" em branco, o sistema deve exibir "O nome é obrigatório".
- **RF-010**: Quando o usuário submete o formulário de Login com credenciais correspondentes a uma conta existente, o sistema deve autenticar o usuário e exibir a Lista de Tarefas.
- **RF-011**: Quando o usuário submete o formulário de Login com credenciais incorretas (e-mail não encontrado ou senha errada), o sistema deve exibir "E-mail ou senha incorretos" sem especificar qual campo está errado.
- **RF-012**: Quando o usuário submete o formulário de Login com campo de e-mail ou senha em branco, o sistema deve exibir "Campo obrigatório" no campo vazio e bloquear a autenticação.
- **RF-013**: Enquanto o usuário está autenticado e reabre o aplicativo, o sistema deve restaurar a sessão ativa e exibir a Lista de Tarefas sem solicitar novo login.
- **RF-014**: O sistema deve armazenar todas as senhas em formato de hash irreversível — nunca em texto puro.

#### Tarefas — CRUD

- **RF-015**: Quando o usuário autenticado toca no botão "+", o sistema deve exibir a tela de Criar Tarefa.
- **RF-016**: Quando o usuário submete o formulário de Criar Tarefa com o campo "Título" em branco, o sistema deve exibir "O título é obrigatório" e bloquear o salvamento.
- **RF-017**: Quando o usuário salva uma nova tarefa válida sem selecionar prioridade, o sistema deve persistir a tarefa com prioridade "Média" como padrão.
- **RF-018**: Quando o usuário salva uma nova tarefa válida, o sistema deve exibi-la no topo da lista de tarefas pendentes.
- **RF-019**: Quando o usuário toca em um card de tarefa, o sistema deve exibir a tela de Editar Tarefa com os campos preenchidos com os dados atuais.
- **RF-020**: Quando o usuário salva alterações em uma tarefa existente, o sistema deve persistir as alterações e exibir os dados atualizados na lista.
- **RF-021**: Quando o usuário confirma a exclusão de uma tarefa no diálogo de confirmação, o sistema deve remover a tarefa permanentemente e atualizar a lista imediatamente.
- **RF-022**: Quando o usuário toca em "Cancelar" ou "Voltar" na tela de Criar ou Editar Tarefa, o sistema deve descartar todas as alterações não salvas e retornar à Lista de Tarefas.

#### Tarefas — Prioridade e Status

- **RF-023**: O sistema deve suportar três níveis de prioridade para cada tarefa: "Baixa", "Média" e "Alta", com "Média" como valor padrão.
- **RF-024**: Quando o usuário toca no indicador de status de uma tarefa pendente, o sistema deve marcar a tarefa como concluída e aplicar representação visual de tarefa concluída (título riscado, opacidade reduzida).
- **RF-025**: Quando o usuário toca no indicador de status de uma tarefa concluída, o sistema deve revertê-la para pendente e restaurar a representação visual normal.

#### Filtro e Busca

- **RF-026**: Quando o usuário seleciona a aba "Pendentes", o sistema deve exibir apenas tarefas com status pendente do usuário autenticado.
- **RF-027**: Quando o usuário seleciona a aba "Concluídas", o sistema deve exibir apenas tarefas com status concluído do usuário autenticado.
- **RF-028**: Quando o usuário seleciona a aba "Todas", o sistema deve exibir todas as tarefas do usuário autenticado independentemente do status.
- **RF-029**: Quando o usuário digita um termo no campo de busca, o sistema deve filtrar a lista exibindo apenas tarefas cujo título contém o termo (busca insensível a maiúsculas/minúsculas).
- **RF-030**: Quando nenhuma tarefa corresponde ao filtro ativo ou ao termo de busca, o sistema deve exibir "Nenhuma tarefa encontrada".
- **RF-031**: Enquanto a lista não possui nenhuma tarefa cadastrada, o sistema deve exibir "Você ainda não tem tarefas. Toque em + para começar."

---

### Key Entities *(include if feature involves data)*

- **Usuário**: Representa a conta local do usuário no dispositivo. Atributos: identificador único, nome, e-mail (único por dispositivo), senha (hash), data de criação.
- **Tarefa**: Representa uma atividade a ser realizada pelo usuário. Atributos: identificador único, vínculo com usuário, título, descrição, data de vencimento, prioridade (baixa / média / alta), status (pendente / concluída), data de criação, data de última atualização.

---

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: O usuário conclui o fluxo completo de criação de conta (do app aberto até a lista de tarefas) em menos de 2 minutos.
- **SC-002**: O usuário conclui o fluxo de login (do app aberto até a lista de tarefas) em menos de 30 segundos.
- **SC-003**: O usuário cria uma nova tarefa completa (título, descrição, data e prioridade) em menos de 1 minuto.
- **SC-004**: A troca entre filtros de aba (Todas / Pendentes / Concluídas) reflete na lista em menos de 0,5 segundo após o toque.
- **SC-005**: A busca por título filtra a lista em menos de 0,5 segundo após cada caractere digitado.
- **SC-006**: 100% das mensagens de erro de validação são exibidas inline no campo correspondente — sem alertas de sistema ou modais.
- **SC-007**: O aplicativo mantém a sessão do usuário entre encerramentos e reabertas do app, sem solicitar novo login.
- **SC-008**: Todas as funcionalidades operam sem conexão com a internet — nenhuma tela ou ação exige rede.
- **SC-009**: Nenhuma senha é armazenada em texto legível no dispositivo — verificável por inspeção direta do banco de dados local.

---

## Assumptions

- O aplicativo é utilizado por um único usuário ativo por dispositivo (sem suporte a troca de contas ou múltiplos perfis simultâneos).
- O dispositivo executa iOS 13+ ou Android 8+ (requisito mínimo do ecossistema Expo).
- O usuário tem espaço em disco disponível para o banco de dados local (estimado em menos de 10 MB para uso normal).
- Não há requisito de exportação, backup ou migração de dados entre dispositivos.
- A data e hora exibidas seguem o fuso horário local do dispositivo.
- A busca opera exclusivamente sobre o campo "Título" da tarefa (não sobre descrição ou outros campos).
- A ordenação padrão da lista é por data de criação decrescente (tarefa mais recente no topo).
- A exclusão de conta não é parte do escopo deste MVP.
