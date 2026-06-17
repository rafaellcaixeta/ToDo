# RELATÓRIO DE CORREÇÃO — OWASP M8 (Security Misconfiguration)

```
Aplicação: Prioriza                  Versão: 1.0.0     Data: 16/06/2026
Referência: relatorio-owasp-m8.md   Escopo: Correções de baixo risco (VULN-M8-001 a M8-005)
```

---

## RESUMO DAS CORREÇÕES APLICADAS

| ID          | Severidade | Arquivo corrigido/criado | Status       |
|-------------|------------|--------------------------|--------------|
| VULN-M8-001 | Alto       | app.json                 | ✅ Corrigido |
| VULN-M8-002 | Médio      | app.json                 | ✅ Corrigido |
| VULN-M8-003 | Médio      | app.json                 | ✅ Corrigido |
| VULN-M8-004 | Baixo      | app.json                 | ✅ Corrigido |
| VULN-M8-005 | Baixo      | .gitignore               | ✅ Corrigido |

**M8 totalmente resolvido nesta iteração.**

---

## DETALHAMENTO DAS CORREÇÕES

---

### VULN-M8-001 — allowBackup habilitado por padrão (Android)

**Severidade:** Alto | **CWE:** CWE-732

**Problema:**
O padrão do Android é `allowBackup=true`, o que permitia que o banco de dados SQLite inteiro (`prioriza.db`) fosse copiado via `adb backup` com o dispositivo desbloqueado, sem necessidade de root. Um atacante com 30 segundos de acesso físico poderia extrair todos os dados do usuário.

**Diff no [app.json](../../app.json):**
```diff
    "android": {
      "adaptiveIcon": { ... },
-     "package": "com.prioriza.app"
+     "package": "com.prioriza.app",
+     "allowBackup": false,
```

**Impacto:**
- Backup ADB passa a falhar silenciosamente para dados do app
- Google Backup Service não inclui mais os dados do Prioriza
- Zero regressão para usuários — nenhuma funcionalidade do app depende de backup

---

### VULN-M8-002 — softwareKeyboardLayoutMode não configurado

**Severidade:** Médio | **CWE:** CWE-16

**Problema:**
Sem `softwareKeyboardLayoutMode`, o comportamento do teclado virtual em Android variava por fabricante e versão do OS, podendo causar o teclado sobrepor campos de formulário nas telas de autenticação.

**Diff no [app.json](../../app.json):**
```diff
+     "softwareKeyboardLayoutMode": "pan",
```

**Por que `"pan"` e não `"resize"`:**
`"pan"` é compatível com o `KeyboardAvoidingView` usado em todas as telas do app (behavior `"height"` no Android) — o par correto para evitar que o teclado tape os inputs sem redimensionar o layout.

---

### VULN-M8-003 — expo-updates sem configuração explícita

**Severidade:** Médio | **CWE:** CWE-16

**Problema:**
O `expo-updates` é ativado por padrão no build de produção do Expo SDK 54. Sem o bloco `"updates"` no `app.json`, o comportamento (canal, frequência de verificação, fallback) era controlado por defaults internos do SDK que podem mudar entre versões.

**Diff no [app.json](../../app.json):**
```diff
+   "updates": {
+     "enabled": true,
+     "checkAutomatically": "ON_LOAD",
+     "fallbackToCacheTimeout": 3000
+   },
+   "runtimeVersion": {
+     "policy": "appVersion"
+   },
```

**Explicação das propriedades:**
- `checkAutomatically: "ON_LOAD"` — verifica updates ao abrir o app (comportamento explícito, não implícito)
- `fallbackToCacheTimeout: 3000` — se o servidor de updates não responder em 3s, usa o bundle em cache sem travar o app
- `runtimeVersion: { "policy": "appVersion" }` — vincula a versão do runtime à versão do app (`version` no `app.json`), evitando que updates OTA de uma versão sejam aplicados em dispositivos com outra versão

---

### VULN-M8-004 — requiresFullscreen ausente no Android

**Severidade:** Baixo | **CWE:** CWE-16

**Problema:**
Sem `requiresFullscreen`, tablets Android podiam exibir o app em janela ou em modo split-screen, quebrando o layout desenhado exclusivamente para portrait em celular.

**Diff no [app.json](../../app.json):**
```diff
+     "requiresFullscreen": true
```

---

### VULN-M8-005 — .gitignore incompleto

**Severidade:** Baixo | **CWE:** CWE-16

**Problema:**
O `.gitignore` existente cobria `node_modules/`, `.expo/` e `.env` / `.env.local`, mas deixava descobertos: chaves de assinatura iOS/Android (`*.jks`, `*.p12`, `*.key`), outros padrões de `.env` (`.env.production`, `.env.test`), artefatos de build (`*.ipa`, `*.apk`), diretório de cobertura (`coverage/`) e output web (`web-build/`).

**Diff no [.gitignore](../../.gitignore):**
```diff
  node_modules/
  .expo/
  dist/
  build/
+ web-build/
+ coverage/
  *.log
  .env
  .env.local
+ .env.*
  .DS_Store
  Thumbs.db
  *.tmp
  *.swp
  .vscode/
  .idea/
  ios/
  android/
+ *.jks
+ *.p8
+ *.p12
+ *.key
+ *.mobileprovision
+ *.orig.*
+ *.ipa
+ *.apk
```

**Nota:** `package-lock.json` **não** foi adicionado ao `.gitignore` — o lockfile deve ser versionado para garantir builds reprodutíveis.

---

## DIFF COMPLETO DO app.json

```diff
  {
    "expo": {
      "name": "Prioriza",
      "slug": "prioriza",
      "version": "1.0.0",
      "orientation": "portrait",
      "icon": "./assets/images/icon.png",
      "scheme": "prioriza",
      "userInterfaceStyle": "light",
      "splash": { ... },
+     "updates": {
+       "enabled": true,
+       "checkAutomatically": "ON_LOAD",
+       "fallbackToCacheTimeout": 3000
+     },
+     "runtimeVersion": {
+       "policy": "appVersion"
+     },
      "ios": {
        "supportsTablet": false,
        "bundleIdentifier": "com.prioriza.app"
      },
      "android": {
        "adaptiveIcon": { ... },
-       "package": "com.prioriza.app"
+       "package": "com.prioriza.app",
+       "allowBackup": false,
+       "softwareKeyboardLayoutMode": "pan",
+       "requiresFullscreen": true
      },
      ...
    }
  }
```

---

## NOTA SOBRE VULN-M5-001 (blocksExternalCleartext)

O relatório M5 sugeria adicionar `"blocksExternalCleartext": true` ao `app.json`. Esta propriedade **não é um campo válido** do schema do Expo. O equivalente Android (`android:usesCleartextTraffic="false"`) já é o comportamento padrão em todos os builds Expo que targeteiam Android 9+ (API 28+) — o que é o caso do Expo SDK 54. Nenhuma configuração adicional é necessária. A proteção está ativa por padrão.

---

## ESTADO ATUAL DE SEGURANÇA (M8)

```
Antes das correções:   Alto: 1 | Médio: 2 | Baixo: 2  (5 total)
Após esta iteração:    Alto: 0 | Médio: 0 | Baixo: 0  (0 pendentes)

Score M8: ✅ RESOLVIDO
```
