import { test, expect, type Page, type BrowserContext } from '@playwright/test'
import path from 'path'

const TIMESTAMP = Date.now()
const EMAIL_BASE = `base_${TIMESTAMP}@prioriza.test`
const SENHA_BASE = process.env.TEST_SENHA ?? 'Senha@123'
const NOME_BASE = 'Usuário Teste'

const SCREENSHOTS = path.join('tests', 'evidencias', 'screenshots')

// Contexto compartilhado: IndexedDB (SQLite) persiste entre os testes
let ctx: BrowserContext
let currentPage: Page | null = null

async function tirarPrint(page: Page, nome: string) {
  await page.screenshot({ path: path.join(SCREENSHOTS, `${nome}.png`), fullPage: true })
}

// Cria uma nova aba dentro do contexto compartilhado, sessão zerada, na tela de login
async function novaPage(): Promise<Page> {
  const page = await ctx.newPage()
  await page.goto('/')
  await page.evaluate(() => localStorage.clear())
  await page.goto('/login')
  await page.getByPlaceholder('seu@email.com').waitFor({ timeout: 30000 })
  return page
}

// Cria a conta base no mesmo contexto que os testes usarão
test.beforeAll(async ({ browser }) => {
  ctx = await browser.newContext()
  const page = await ctx.newPage()

  await page.goto('/criar-conta')
  await page.getByPlaceholder('Seu nome completo').waitFor({ timeout: 30000 })
  await page.getByPlaceholder('Seu nome completo').fill(NOME_BASE)
  await page.getByPlaceholder('seu@email.com').fill(EMAIL_BASE)
  await page.getByPlaceholder('Mínimo 6 caracteres').fill(SENHA_BASE)
  await page.getByPlaceholder('Repita a senha').fill(SENHA_BASE)
  await page.getByText('Criar Conta', { exact: true }).click()
  await page.getByText('Sair').waitFor({ timeout: 15000 })
  await page.getByText('Sair').click()
  await page.close()
})

test.afterAll(async () => {
  await ctx?.close()
})

test.afterEach(async () => {
  await currentPage?.close()
  currentPage = null
})

// --------------------------------------------------------------------------
// CT01 — Login com credenciais válidas
// --------------------------------------------------------------------------
test('CT01 - Login com credenciais válidas', async () => {
  currentPage = await novaPage()

  await tirarPrint(currentPage, 'CT01-01-tela-login')

  await currentPage.getByPlaceholder('seu@email.com').fill(EMAIL_BASE)
  await currentPage.getByPlaceholder('Sua senha').fill(SENHA_BASE)

  await tirarPrint(currentPage, 'CT01-02-credenciais-preenchidas')

  await currentPage.getByText('Entrar', { exact: true }).click()

  await expect(currentPage.getByText('Prioriza')).toBeVisible({ timeout: 15000 })

  await tirarPrint(currentPage, 'CT01-03-lista-tarefas-visivel')

  expect(currentPage.url()).toContain('localhost:19006')
})

// --------------------------------------------------------------------------
// CT02 — Login com senha incorreta
// --------------------------------------------------------------------------
test('CT02 - Login com senha incorreta', async () => {
  currentPage = await novaPage()

  await tirarPrint(currentPage, 'CT02-01-tela-login')

  await currentPage.getByPlaceholder('seu@email.com').fill(EMAIL_BASE)
  await currentPage.getByPlaceholder('Sua senha').fill('senha_errada')
  await currentPage.getByText('Entrar', { exact: true }).click()

  await expect(currentPage.getByText('E-mail ou senha incorretos')).toBeVisible({ timeout: 10000 })

  await tirarPrint(currentPage, 'CT02-02-erro-senha-incorreta')
})

// --------------------------------------------------------------------------
// CT03 — Login com e-mail não cadastrado
// --------------------------------------------------------------------------
test('CT03 - Login com e-mail não cadastrado', async () => {
  currentPage = await novaPage()

  await tirarPrint(currentPage, 'CT03-01-tela-login')

  await currentPage.getByPlaceholder('seu@email.com').fill('inexistente@prioriza.test')
  await currentPage.getByPlaceholder('Sua senha').fill('qualquersenha')
  await currentPage.getByText('Entrar', { exact: true }).click()

  await expect(currentPage.getByText('E-mail ou senha incorretos')).toBeVisible({ timeout: 10000 })

  await tirarPrint(currentPage, 'CT03-02-erro-email-nao-cadastrado')
})

// --------------------------------------------------------------------------
// CT04 — Criar nova conta com dados válidos
// --------------------------------------------------------------------------
test('CT04 - Criar conta com dados válidos', async () => {
  currentPage = await novaPage()
  const emailNovo = `novo_${TIMESTAMP}@prioriza.test`

  // Navega diretamente para evitar conflito de dois campos simultâneos durante transição de tela
  await currentPage.goto('/criar-conta')
  await currentPage.getByPlaceholder('Seu nome completo').waitFor({ timeout: 10000 })

  await tirarPrint(currentPage, 'CT04-01-tela-criar-conta')

  await currentPage.getByPlaceholder('Seu nome completo').fill('Novo Usuário')
  await currentPage.getByPlaceholder('seu@email.com').fill(emailNovo)
  await currentPage.getByPlaceholder('Mínimo 6 caracteres').fill('Senha@456')
  await currentPage.getByPlaceholder('Repita a senha').fill('Senha@456')

  await tirarPrint(currentPage, 'CT04-02-formulario-preenchido')

  await currentPage.getByText('Criar Conta', { exact: true }).click()

  await expect(currentPage.getByText('Prioriza')).toBeVisible({ timeout: 15000 })

  await tirarPrint(currentPage, 'CT04-03-conta-criada-sucesso')
})

// --------------------------------------------------------------------------
// CT05 — Criar conta com e-mail já cadastrado
// --------------------------------------------------------------------------
test('CT05 - Criar conta com e-mail já cadastrado', async () => {
  currentPage = await novaPage()

  // Navega diretamente para evitar conflito de dois campos simultâneos durante transição de tela
  await currentPage.goto('/criar-conta')
  await currentPage.getByPlaceholder('Seu nome completo').waitFor({ timeout: 10000 })

  await tirarPrint(currentPage, 'CT05-01-tela-criar-conta')

  await currentPage.getByPlaceholder('Seu nome completo').fill('Outro Usuário')
  await currentPage.getByPlaceholder('seu@email.com').fill(EMAIL_BASE)
  await currentPage.getByPlaceholder('Mínimo 6 caracteres').fill('Senha@789')
  await currentPage.getByPlaceholder('Repita a senha').fill('Senha@789')

  await currentPage.getByText('Criar Conta', { exact: true }).click()

  await expect(currentPage.getByText('Este e-mail já está sendo utilizado')).toBeVisible({ timeout: 10000 })

  await tirarPrint(currentPage, 'CT05-02-erro-email-duplicado')
})

// --------------------------------------------------------------------------
// CT06 — Sair da conta
// --------------------------------------------------------------------------
test('CT06 - Sair da conta (logout)', async () => {
  currentPage = await novaPage()

  await currentPage.getByPlaceholder('seu@email.com').fill(EMAIL_BASE)
  await currentPage.getByPlaceholder('Sua senha').fill(SENHA_BASE)
  await currentPage.getByText('Entrar', { exact: true }).click()
  await expect(currentPage.getByText('Prioriza')).toBeVisible({ timeout: 15000 })

  await tirarPrint(currentPage, 'CT06-01-logado-antes-de-sair')

  await currentPage.getByText('Sair').click()

  await expect(currentPage.getByText('Entrar na sua conta')).toBeVisible({ timeout: 10000 })

  await tirarPrint(currentPage, 'CT06-02-voltou-para-login')
})
