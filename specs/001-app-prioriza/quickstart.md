# Quickstart: Validação do Prioriza

**Feature**: 001-app-prioriza
**Data**: 2026-06-09

---

## Pré-requisitos

- Node.js 18+
- Expo CLI: `npm install -g expo-cli`
- Expo Go instalado no celular (iOS ou Android)
- O celular e o computador na mesma rede Wi-Fi

---

## Setup Inicial

```bash
# 1. Criar projeto Expo com TypeScript
npx create-expo-app prioriza --template blank-typescript
cd prioriza

# 2. Instalar dependências do ecossistema Expo
npx expo install expo-router expo-sqlite expo-crypto expo-secure-store \
  expo-font expo-splash-screen @expo-google-fonts/inter \
  @react-native-community/datetimepicker react-native-safe-area-context \
  react-native-screens react-native-gesture-handler

# 3. Instalar dependências npm
npm install react-hook-form dayjs

# 4. Iniciar o servidor de desenvolvimento
npx expo start --clear
```

---

## Cenário 1: Criar Conta (RF-003 a RF-009)

**Objetivo**: Verificar que o formulário valida corretamente e cria a conta.

**Passos**:
1. Abrir o app no Expo Go → deve exibir a tela de Login
2. Tocar em "Criar conta"
3. Tentar salvar com todos os campos em branco → deve exibir erros inline em cada campo
4. Preencher nome com 1 caractere → deve exibir erro de tamanho mínimo
5. Preencher e-mail inválido (ex: "teste") → deve exibir "Informe um e-mail válido"
6. Preencher senha com menos de 6 caracteres → deve exibir erro de tamanho
7. Preencher senha só com letras (sem número) → deve exibir erro de complexidade
8. Preencher senha e confirmar com valores diferentes → deve exibir "As senhas não coincidem"
9. Preencher tudo corretamente → deve navegar para a Lista de Tarefas
10. Fechar o app e reabrir → deve manter a sessão (não pedir login novamente)

**Resultado esperado**: Conta criada, sessão persistida, lista de tarefas exibida.

---

## Cenário 2: Login (RF-010 a RF-013)

**Objetivo**: Verificar autenticação com credenciais corretas e bloqueio com incorretas.

**Pré-requisito**: Conta criada no Cenário 1.

**Passos**:
1. Na tela de Login, deixar campos em branco e tocar em "Entrar" → deve exibir "Campo obrigatório"
2. Preencher e-mail correto e senha errada → deve exibir "E-mail ou senha incorretos"
3. Preencher e-mail não cadastrado → deve exibir "E-mail ou senha incorretos"
4. Preencher e-mail e senha corretos → deve navegar para a Lista de Tarefas

**Resultado esperado**: Login funciona com credenciais corretas, bloqueio sem revelar qual campo está errado.

---

## Cenário 3: Criar e Editar Tarefas (RF-015 a RF-022)

**Objetivo**: Verificar CRUD completo de tarefas.

**Passos**:
1. Na Lista de Tarefas, tocar no botão "+" → deve abrir tela de Criar Tarefa
2. Tentar salvar sem título → deve exibir "O título é obrigatório"
3. Preencher apenas o título e salvar → deve criar com prioridade "Média" e aparecer no topo da lista
4. Criar outra tarefa com todos os campos (título, descrição, data, prioridade "Alta")
5. Tocar em um card de tarefa → deve abrir tela de Editar com campos preenchidos
6. Alterar o título e salvar → deve atualizar na lista imediatamente
7. Tocar em Editar → tocar em "Excluir" → confirmar → tarefa deve desaparecer da lista
8. Tocar em "+" → preencher alguns campos → tocar em Cancelar → nenhuma tarefa deve ser criada

**Resultado esperado**: CRUD funcional, dados persistidos corretamente no banco.

---

## Cenário 4: Status e Prioridade (RF-023 a RF-025)

**Objetivo**: Verificar marcação de conclusão e representação visual de prioridade.

**Passos**:
1. Criar 3 tarefas com prioridades diferentes (Baixa, Média, Alta)
2. Verificar que cada card tem badge de prioridade com cor distinta
3. Tocar no indicador de status de uma tarefa pendente → deve aparecer riscada e com opacidade reduzida
4. Tocar no mesmo indicador novamente → deve voltar ao estado normal (pendente)

**Resultado esperado**: Status alternado corretamente, feedback visual imediato.

---

## Cenário 5: Filtro e Busca (RF-026 a RF-031)

**Objetivo**: Verificar filtros de aba e busca por título.

**Pré-requisito**: Ao menos 3 tarefas criadas, algumas concluídas e outras pendentes.

**Passos**:
1. Tocar na aba "Pendentes" → apenas tarefas pendentes devem aparecer
2. Marcar uma tarefa como concluída enquanto na aba "Pendentes" → deve desaparecer imediatamente
3. Tocar na aba "Concluídas" → a tarefa marcada deve aparecer aqui
4. Tocar na aba "Todas" → todas as tarefas aparecem
5. Digitar parte de um título no campo de busca → apenas tarefas com esse trecho devem aparecer
6. Digitar em maiúsculas quando o título está em minúsculas → deve encontrar mesmo assim
7. Digitar algo que não existe → deve exibir "Nenhuma tarefa encontrada"
8. Limpar o campo de busca → lista completa deve retornar

**Resultado esperado**: Filtros e busca funcionam corretamente e independentemente.

---

## Cenário 6: Estado Vazio (RF-031)

**Objetivo**: Verificar comportamento quando não há tarefas.

**Passos**:
1. Criar uma conta nova (sem tarefas)
2. Verificar que a lista exibe "Você ainda não tem tarefas. Toque em + para começar."

**Resultado esperado**: Mensagem de estado vazio exibida corretamente.

---

## Verificação de Segurança (RF-014)

**Objetivo**: Confirmar que senhas não são armazenadas em texto puro.

**Como verificar** (requer Expo Dev Client ou ferramentas de debug):
1. Criar uma conta com senha "Senha123"
2. Usar SQLite browser ou `npx expo install expo-sqlite` com logs para inspecionar o banco
3. Verificar que o campo `senha_hash` contém uma string hexadecimal de 64 caracteres (SHA-256)
4. Verificar que a string NÃO é "Senha123" nem qualquer variação legível

**Resultado esperado**: `senha_hash` = string hex de 64 chars, nunca o texto da senha.
