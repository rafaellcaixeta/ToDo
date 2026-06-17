import { test, expect, type Page } from '@playwright/test'
import path from 'path'

const TIMESTAMP = Date.now()
const EMAIL = `tarefas_${TIMESTAMP}@prioriza.test`
const SENHA = process.env.TEST_SENHA ?? 'Senha@123'
const NOME = 'Testador Tarefas'

const SCREENSHOTS = path.join('tests', 'evidencias', 'screenshots')
const TITULO_TAREFA = 'Estudar para a prova de Cálculo'

let sharedPage: Page

async function tirarPrint(page: Page, nome: string) {
  await page.screenshot({ path: path.join(SCREENSHOTS, `${nome}.png`), fullPage: true })
}

// Cria conta e faz login uma vez; todos os 4 testes compartilham a sessão
test.beforeAll(async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } })
  sharedPage = await context.newPage()

  await sharedPage.goto('/criar-conta')
  await sharedPage.getByPlaceholder('Seu nome completo').waitFor({ timeout: 30000 })
  await sharedPage.getByPlaceholder('Seu nome completo').fill(NOME)
  await sharedPage.getByPlaceholder('seu@email.com').fill(EMAIL)
  await sharedPage.getByPlaceholder('Mínimo 6 caracteres').fill(SENHA)
  await sharedPage.getByPlaceholder('Repita a senha').fill(SENHA)
  await sharedPage.getByText('Criar Conta', { exact: true }).click()
  await expect(sharedPage.getByText('Prioriza')).toBeVisible({ timeout: 15000 })
})

test.afterAll(async () => {
  await sharedPage?.close()
})

// --------------------------------------------------------------------------
// CT07 — Criar nova tarefa
// --------------------------------------------------------------------------
test('CT07 - Criar nova tarefa', async () => {
  await tirarPrint(sharedPage, 'CT07-01-lista-vazia')

  // FAB usa Ionicons (SVG), acessível via aria-label mapeado de accessibilityLabel
  await sharedPage.getByLabel('Criar nova tarefa').click()
  await sharedPage.getByPlaceholder('O que precisa ser feito?').waitFor({ timeout: 10000 })

  await tirarPrint(sharedPage, 'CT07-02-formulario-nova-tarefa')

  await sharedPage.getByPlaceholder('O que precisa ser feito?').fill(TITULO_TAREFA)
  await sharedPage.getByPlaceholder('Adicione mais detalhes...').fill('Revisão dos capítulos 1 ao 5')

  await tirarPrint(sharedPage, 'CT07-03-tarefa-preenchida')

  await sharedPage.getByText('Criar tarefa', { exact: true }).click()

  await expect(sharedPage.getByText(TITULO_TAREFA)).toBeVisible({ timeout: 10000 })

  await tirarPrint(sharedPage, 'CT07-04-tarefa-criada-na-lista')
})

// --------------------------------------------------------------------------
// CT08 — Buscar tarefa pelo título
// --------------------------------------------------------------------------
test('CT08 - Buscar tarefa pelo título', async () => {
  if (!sharedPage.url().endsWith('/')) {
    await sharedPage.goto('/')
    await expect(sharedPage.getByText('Prioriza')).toBeVisible({ timeout: 15000 })
  }

  await tirarPrint(sharedPage, 'CT08-01-lista-antes-da-busca')

  await sharedPage.getByPlaceholder('Buscar tarefa...').fill('Cálculo')

  await expect(sharedPage.getByText(TITULO_TAREFA)).toBeVisible({ timeout: 5000 })

  await tirarPrint(sharedPage, 'CT08-02-resultado-da-busca')

  await sharedPage.getByPlaceholder('Buscar tarefa...').fill('xyzxyzxyz')

  await expect(sharedPage.getByText(/nenhuma tarefa/i)).toBeVisible({ timeout: 5000 })

  await tirarPrint(sharedPage, 'CT08-03-busca-sem-resultado')

  await sharedPage.getByPlaceholder('Buscar tarefa...').clear()
})

// --------------------------------------------------------------------------
// CT09 — Marcar tarefa como concluída (some da aba Tarefas)
// --------------------------------------------------------------------------
test('CT09 - Marcar tarefa como concluída', async () => {
  await tirarPrint(sharedPage, 'CT09-01-tarefa-pendente')

  // O toggle tem aria-label "Marcar como concluída" mapeado de accessibilityLabel no RN
  await sharedPage.getByLabel('Marcar como concluída').click()

  await expect(sharedPage.getByText(TITULO_TAREFA)).toBeHidden({ timeout: 10000 })

  await tirarPrint(sharedPage, 'CT09-02-tarefa-removida-da-lista-principal')
})

// --------------------------------------------------------------------------
// CT10 — Tarefa concluída aparece no Histórico
// --------------------------------------------------------------------------
test('CT10 - Tarefa concluída aparece no Histórico', async () => {
  await tirarPrint(sharedPage, 'CT10-01-aba-tarefas-sem-a-tarefa')

  await sharedPage.getByText('Histórico').last().click()
  await sharedPage.waitForTimeout(1000)

  await tirarPrint(sharedPage, 'CT10-02-aba-historico')

  await expect(sharedPage.getByText(TITULO_TAREFA)).toBeVisible({ timeout: 10000 })

  await tirarPrint(sharedPage, 'CT10-03-tarefa-concluida-no-historico')
})
