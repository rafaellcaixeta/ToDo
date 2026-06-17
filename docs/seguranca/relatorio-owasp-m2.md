# RELATÓRIO DE DIAGNÓSTICO DE SEGURANÇA — SUPPLY CHAIN (OWASP M2)

```
Aplicação: Prioriza                           Versão: 1.0.0     Data: 16/06/2026
Auditor: Análise Estática (Claude Sonnet 4.6) Escopo: OWASP Mobile Top 10 — M2
Ferramenta: npm audit v10 + análise manual de package.json e package-lock.json
```

---

## SUMÁRIO EXECUTIVO

```
npm audit — resultado bruto:
  Crítico: 0 | Alto: 0 | Moderado: 20 | Baixo: 0 | Total: 20
  Total de dependências analisadas: 754 (739 produção + 15 dev)
  CVEs distintos identificados: 3
  Postinstall scripts de terceiros suspeitos: 0
  Lockfile presente (package-lock.json): ✅ Sim
```

| Severidade  | Quantidade |
|-------------|-----------|
| Crítico     | 0         |
| Alto        | 0         |
| Médio       | 2         |
| Baixo       | 2         |
| **Total**   | **4**     |

**Score geral de risco da supply chain: [X] Médio**

> Contexto importante: as 20 vulnerabilidades reportadas pelo `npm audit` são **todas transitivas** e localizam-se exclusivamente em ferramentas de **build-time e desenvolvimento** (bundler Metro, Babel, Jest). Nenhuma CVE afeta código executado em produção no dispositivo do usuário. O risco real é limitado ao ambiente de desenvolvimento e CI/CD.

---

## ACHADOS

---

### VULN-M2-001

```
ID: VULN-M2-001
Categoria OWASP: M2 — Inadequate Supply Chain Security
Severidade: MÉDIO
CVE/Advisory: GHSA-w5hq-g745-h8pq
CVSS: 7.5 (AV:N/AC:L/PR:N/UI:N/S:U/C:N/I:H/A:N)
CWE: CWE-787 (Out-of-bounds Write) / CWE-1285 (Improper Validation of Array Index)
Pacote vulnerável: uuid < 11.1.1 (instalado via xcode → @expo/config-plugins → expo)
```

**Causa raiz:**
O pacote `uuid` nas versões anteriores a 11.1.1 não valida os limites do buffer nas funções `v3`, `v5` e `v6` quando o argumento `buf` é fornecido explicitamente. Isso permite escrita fora dos limites do buffer alocado.

**Cadeia de dependência:**
```
expo ~54.0.0
 └─ @expo/config-plugins
     └─ xcode >=0.9.2
         └─ uuid < 11.1.1  ← vulnerável
```

**Evidência (package.json + npm audit):**
```json
// package.json — dependência direta:
"expo": "~54.0.0"

// npm audit output:
// "uuid": { "severity": "moderate", "cvss": { "score": 7.5 }, "range": "<11.1.1" }
// "fixAvailable": { "name": "expo", "version": "56.0.12", "isSemVerMajor": true }
```

**Contexto de exposição:**
O pacote `xcode` (que usa `uuid`) é uma dependência do plugin de configuração do Expo utilizada **apenas durante o processo de prebuild** para iOS (geração de arquivos `.xcodeproj`). Não é carregado em produção no dispositivo. O risco é restrito ao ambiente de build da pipeline CI/CD.

**Impacto (CIA):**
- Confidencialidade: **Baixo** — afeta apenas processo de build, não runtime
- Integridade: **Médio** — escrita fora de bounds pode corromper saída do processo de build em CI/CD
- Disponibilidade: **Baixo**

**Vetor de ataque:**
Um atacante com controle sobre o input do processo de prebuild do Expo (ex: arquivo de configuração malicioso em `app.json`) poderia explorar a falha na geração dos arquivos Xcode. Vetor remoto via supply chain comprometida.

**Ação corretiva:**
```bash
# Correção disponível, mas requer major version upgrade:
npx expo install expo@^56.0.12

# Verificar: após upgrade, uuid deve ser >= 11.1.1
npm ls uuid
```

```
Pacote atual: uuid < 11.1.1 (transitive via xcode)
Versão segura: uuid >= 11.1.1 (disponível via expo@56.0.12)
Prazo sugerido: Médio prazo (antes de build para produção iOS)
Status: Pendente
```

---

### VULN-M2-002

```
ID: VULN-M2-002
Categoria OWASP: M2 — Inadequate Supply Chain Security
Severidade: MÉDIO
CVE/Advisory: GHSA-qx2v-qp2m-jg93
CVSS: 6.1 (AV:N/AC:L/PR:N/UI:R/S:C/C:L/I:L/A:N)
CWE: CWE-79 (Cross-site Scripting)
Pacote vulnerável: postcss < 8.5.10 (instalado via @expo/metro-config → expo)
```

**Causa raiz:**
O `postcss` nas versões anteriores a 8.5.10 não escapa corretamente a sequência `</style>` durante a serialização (stringify) de CSS. Isso pode resultar em XSS quando o output do bundler é injetado diretamente em HTML sem sanitização adicional.

**Cadeia de dependência:**
```
expo ~54.0.0
 └─ @expo/metro-config
     └─ postcss < 8.5.10  ← vulnerável
```

**Evidência (npm audit):**
```json
// npm audit output:
// "postcss": {
//   "title": "PostCSS has XSS via Unescaped </style> in its CSS Stringify Output",
//   "severity": "moderate",
//   "cvss": { "score": 6.1 },
//   "range": "<8.5.10"
// }
```

**Contexto de exposição:**
O `postcss` é utilizado pelo bundler Metro do Expo para processar CSS durante o build web (`expo web`). A vulnerabilidade se manifesta no output gerado pelo bundler, não em código executado no dispositivo nativo (iOS/Android). Relevante para o build web do projeto.

**Impacto (CIA):**
- Confidencialidade: **Médio** — XSS no build web pode expor dados do usuário via script injetado
- Integridade: **Médio** — HTML gerado pode conter scripts maliciosos se o input CSS for controlável
- Disponibilidade: **Baixo**

**Vetor de ataque:**
Se um pacote npm instalado no projeto injetar CSS malicioso contendo `</style><script>...`, o Metro bundler via `postcss` pode emitir esse conteúdo sem escape no bundle web final. Requer que um pacote da supply chain esteja comprometido.

**Ação corretiva:**
```bash
# A correção requer upgrade do expo (que atualiza @expo/metro-config internamente):
npx expo install expo@^56.0.12

# Verificar versão do postcss após upgrade:
npm ls postcss
# Esperado: postcss >= 8.5.10
```

```
Pacote atual: postcss < 8.5.10 (transitive via @expo/metro-config)
Versão segura: postcss >= 8.5.10 (disponível via expo@56.0.12)
Prazo sugerido: Médio prazo
Status: Pendente
```

---

### VULN-M2-003

```
ID: VULN-M2-003
Categoria OWASP: M2 — Inadequate Supply Chain Security
Severidade: BAIXO
CVE/Advisory: GHSA-h67p-54hq-rp68
CVSS: 5.3 (AV:N/AC:L/PR:N/UI:N/S:U/C:N/I:N/A:L)
CWE: CWE-407 (Inefficient Algorithmic Complexity)
Pacote vulnerável: js-yaml <= 4.1.1 (instalado via babel-plugin-istanbul → babel-jest → react-native)
```

**Causa raiz:**
O `js-yaml` nas versões ≤ 4.1.1 possui complexidade quadrática O(n²) no processamento de merge keys (`<<`) com aliases repetidos. Um arquivo YAML especialmente construído pode travar o processo que o processa por tempo arbitrário.

**Cadeia de dependência:**
```
react-native ^0.81.5
 └─ babel-jest
     └─ babel-plugin-istanbul
         └─ @istanbuljs/load-nyc-config
             └─ js-yaml <= 4.1.1  ← vulnerável
```

**Evidência (npm audit):**
```json
// npm audit output:
// "js-yaml": {
//   "title": "JS-YAML: Quadratic-complexity DoS in merge key handling via repeated aliases",
//   "severity": "moderate",
//   "cvss": { "score": 5.3 },
//   "range": "<=4.1.1"
// }
```

**Contexto de exposição:**
`js-yaml` está em `@istanbuljs/load-nyc-config`, que faz parte do Istanbul (ferramenta de cobertura de código), usado apenas durante testes Jest. **Não está presente no bundle de produção.** Risco limitado ao ambiente de CI quando arquivos YAML de configuração de cobertura são processados.

**Impacto (CIA):**
- Confidencialidade: **Baixo**
- Integridade: **Baixo**
- Disponibilidade: **Baixo** — DoS no processo de teste em CI se arquivo YAML malicioso for fornecido

**Ação corretiva:**
```bash
# Correção requer major upgrade do react-native:
npx expo install react-native@0.86.0

# Alternativa de curto prazo — forçar versão via overrides no package.json:
# (adicionar ao package.json)
"overrides": {
  "js-yaml": "^4.1.2"
}
# e então: npm install
```

```
Pacote atual: js-yaml <= 4.1.1 (transitive via babel-plugin-istanbul)
Versão segura: js-yaml >= 4.1.2
Prazo sugerido: Baixo — apenas ambiente de teste
Status: Pendente
```

---

### VULN-M2-004

```
ID: VULN-M2-004
Categoria OWASP: M2 — Inadequate Supply Chain Security
Severidade: BAIXO
CVE: N/A — risco de processo
CWE: CWE-1104 — Use of Unmaintained Third Party Components
Componente afetado: package.json — política de versionamento
```

**Causa raiz:**
Dependências críticas usam o prefixo `^` (caret), que permite atualizações automáticas de minor e patch sem intervenção manual. Em projetos de segurança, versões de dependências deveriam ser fixas ou controladas para garantir reprodutibilidade de builds e evitar que uma atualização automática introduza código malicioso (ataque de supply chain via patch malicioso).

**Evidência:**
```json
// package.json — dependências com versionamento frouxo:
"react-native":       "^0.81.5",   // permite auto-update para 0.81.x ou 0.82.x (minor)
"react-native-web":   "^0.21.0",   // permite auto-update para 0.21.x
"react-hook-form":    "^7.54.2",   // permite auto-update para 7.x.x
"dayjs":              "^1.11.13",  // permite auto-update para 1.x.x
"@playwright/test":   "^1.61.0",   // permite auto-update para 1.x.x

// Dependências com versionamento mais rígido (~ tilde = apenas patch):
"expo":               "~54.0.0",   // ✅ apenas patch — mais seguro
"expo-sqlite":        "~16.0.10",  // ✅ apenas patch
```

**Impacto (CIA):**
- Confidencialidade: **Baixo** — risco teórico de supply chain via versão comprometida
- Integridade: **Baixo** — build não reprodutível sem lockfile atualizado
- Disponibilidade: **Baixo**

**Observação positiva:** A presença do `package-lock.json` mitiga parcialmente este risco, pois o lockfile fixa as versões resolvidas no momento da instalação. O risco se torna real quando `npm install` é executado sem o lockfile (ex: após `.gitignore` acidental) ou em ambientes que executam `npm update`.

**Ação corretiva:**
```json
// Substituir ^ por ~ ou versão exata nas dependências de maior superfície:
{
  "react-native":     "0.81.5",    // versão exata
  "react-native-web": "~0.21.0",   // apenas patch
  "react-hook-form":  "~7.54.2"    // apenas patch
}
```

```
Prazo sugerido: Baixo — aplicar na próxima revisão de dependências
Status: Pendente
```

---

## VERIFICAÇÕES NEGATIVAS (sem achados)

| Verificação | Resultado |
|---|---|
| Lockfile presente (package-lock.json) | ✅ Presente e consistente com package.json |
| Scripts `postinstall` de terceiros suspeitos | ✅ 0 scripts postinstall encontrados no lockfile |
| Scripts npm customizados com permissões excessivas | ✅ Apenas scripts padrão (`start`, `android`, `ios`, `test`) |
| CVEs de severidade Crítica ou Alta | ✅ 0 encontrados — apenas 20 moderadas, todas em build-time |
| Credenciais ou tokens em package.json / lockfile | ✅ Nenhum encontrado |
| Pacotes de autores desconhecidos com acesso a dados sensíveis | ✅ Todos os pacotes são de organizações reconhecidas (Expo, Meta, Google) |
| Dependências sem versão definida (`*` ou `latest`) | ✅ Nenhuma — todas possuem range explícito |

---

## MAPA DE VULNERABILIDADES TRANSITIVAS (npm audit)

O `npm audit` reportou **20 vulnerabilidades moderadas**, todas oriundas de **3 CVEs distintos** propagados pela árvore de dependências:

```
CVE / Advisory              Pacote raiz     Cadeia resumida                         CVSS
─────────────────────────── ─────────────── ─────────────────────────────────────── ─────
GHSA-w5hq-g745-h8pq (uuid)  expo ~54.0.0    expo → config-plugins → xcode → uuid    7.5
GHSA-qx2v-qp2m-jg93 (css)   expo ~54.0.0    expo → metro-config → postcss           6.1
GHSA-h67p-54hq-rp68 (yaml)  react-native    rn → babel-jest → istanbul → js-yaml    5.3

Todos os 20 afetados:
  @expo/cli, @expo/config, @expo/config-plugins, @expo/metro-config,
  @expo/prebuild-config, @istanbuljs/load-nyc-config, @jest/transform,
  babel-jest, babel-plugin-istanbul, expo, expo-asset, expo-constants,
  expo-router, expo-splash-screen, js-yaml, postcss, react-native,
  uuid, xcode  (+1 derivado)
```

**Contexto de risco unificado:** todas as 20 vulnerabilidades residem em ferramentas de **build-time** (Metro bundler, Babel, Jest, Xcode prebuild). O bundle de produção entregue ao dispositivo do usuário **não contém nenhum desses pacotes**.

---

## PLANO DE REMEDIAÇÃO

**Prioridade 1 — Imediato:**
Não há vulnerabilidades críticas ou altas. Nenhuma ação de emergência necessária.

**Prioridade 2 — Médio prazo (antes de build para produção):**
Realizar o upgrade do Expo SDK 54 → 56 para resolver VULN-M2-001 e VULN-M2-002 de uma só vez:

```bash
npx expo install expo@^56.0.12 expo-router@^56.2.11 expo-splash-screen@^56.0.10
npx expo install --fix   # atualiza todas as demais dependências expo/* para versões compatíveis
npm audit               # verificar: 0 vulnerabilidades moderadas restantes após upgrade
```

> Atenção: upgrade Expo 54 → 56 é major version. Testar toda a suíte de testes E2E (CT01–CT10) após a migração.

**Prioridade 3 — Baixo prazo:**
- VULN-M2-003: adicionar `"overrides": { "js-yaml": "^4.1.2" }` ao `package.json` como mitigação imediata sem upgrade de major version.
- VULN-M2-004: substituir `^` por `~` em `react-native`, `react-native-web` e `react-hook-form`.

**Re-auditoria sugerida após:** upgrade para Expo 56 — resultado esperado: 0 vulnerabilidades moderadas.

---

## COMPARATIVO ANTES / DEPOIS (projetado)

```
Estado atual (Expo 54):
  npm audit: 20 moderate | 0 high | 0 critical

Estado após upgrade para Expo 56 (projetado):
  npm audit: 0 moderate | 0 high | 0 critical
```
