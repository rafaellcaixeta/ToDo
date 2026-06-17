# RELATÓRIO DE DIAGNÓSTICO DE SEGURANÇA — SECURITY MISCONFIGURATION (OWASP M8)

```
Aplicação: Prioriza                           Versão: 1.0.0     Data: 16/06/2026
Auditor: Análise Estática (Claude Sonnet 4.6) Escopo: OWASP Mobile Top 10 — M8
Referência: OWASP Mobile Top 10 2024 — M8: Security Misconfiguration
```

---

## SUMÁRIO EXECUTIVO

| Severidade  | Quantidade |
|-------------|-----------|
| Crítico     | 0         |
| Alto        | 1         |
| Médio       | 2         |
| Baixo       | 2         |
| **Total**   | **5**     |

**Score geral de risco: Alto**

> Contexto: o Prioriza usa Expo Managed Workflow, portanto não há `AndroidManifest.xml` ou `Info.plist` customizados no repositório — esses arquivos são gerados pelo Expo durante o prebuild/build. As configurações de segurança do manifesto são controladas via `app.json` e plugins de configuração. Achados identificados baseiam-se nos defaults do Expo 54 e nas omissões no `app.json` atual.

---

## ACHADOS

---

### VULN-M8-001

```
ID: VULN-M8-001
Categoria OWASP: M8 — Security Misconfiguration
Severidade: ALTO
CWE: CWE-732 — Incorrect Permission Assignment for Critical Resource
Componente afetado: app.json — ausência de android.allowBackup = false
```

**Causa raiz:**
O `app.json` não define `allowBackup: false` para Android. O padrão do Android SDK é `android:allowBackup="true"`, o que significa que o banco de dados SQLite (`prioriza.db`) e os dados do SecureStore são incluídos em backups criados via ADB (`adb backup`) ou pelo serviço de backup automático do Google (Android Backup Service). Um atacante com acesso físico ao dispositivo desbloqueado ou um backup não criptografado na nuvem pode restaurar esses dados em outro dispositivo e acessar todas as tarefas e credenciais.

**Evidência:**
```json
// app.json — estado atual:
{
  "expo": {
    "android": {
      "adaptiveIcon": { ... },
      "package": "com.prioriza.app"
      // ↑ sem "allowBackup": false
      // ↑ sem "fullBackupContent": "..." para controle granular
    }
  }
}

// AndroidManifest gerado pelo Expo SDK 54 (default):
// <application android:allowBackup="true" ...>
// ← banco prioriza.db incluído em backups ADB e Google

// Dados expostos via backup:
// - SQLite: /data/data/com.prioriza.app/databases/prioriza.db
//   → tabela usuarios (nome, email, senha_hash)
//   → tabela tarefas (todos os dados do usuário)
// - SharedPreferences: token de sessão (ID inteiro)
```

**Impacto (CIA):**
- Confidencialidade: **Alto** — todos os dados de usuário restauráveis em outro dispositivo sem autenticação
- Integridade: **Alto** — backup adulterado pode ser restaurado (ex: injetar tarefa, alterar hash de senha)
- Disponibilidade: **Baixo**

**Vetor de ataque:**
```bash
# Atacante com dispositivo desbloqueado por 30 segundos:
adb backup -noapk com.prioriza.app -f prioriza_backup.ab
# → arquivo prioriza_backup.ab contém prioriza.db em plain text (se não criptografado)

# Extrair banco do backup:
( printf "\x1f\x8b\x08\x00\x00\x00\x00\x00" ; tail -c +25 prioriza_backup.ab ) | \
  tar xfvz - apps/com.prioriza.app/db/prioriza.db

# Acessar dados:
sqlite3 prioriza.db "SELECT * FROM usuarios"
```

**Recomendação:**
Desabilitar backup ADB ou configurar backup granular:

```json
// app.json — opção 1: desabilitar completamente:
{
  "expo": {
    "android": {
      "package": "com.prioriza.app",
      "allowBackup": false
    }
  }
}

// opção 2: backup seletivo (excluir banco, manter preferências de UI):
// Requer criar res/xml/backup_rules.xml via plugin de configuração
```

> Nota: `expo-secure-store` usa Android Keystore para proteção criptográfica no dispositivo, mas o SecureStore pode ser incluído em backups como dado cifrado. O banco SQLite, contudo, não tem proteção adicional e é copiado em plain text.

```
Prazo sugerido: Imediato (1 linha no app.json)
Status: Pendente
```

---

### VULN-M8-002

```
ID: VULN-M8-002
Categoria OWASP: M8 — Security Misconfiguration
Severidade: MÉDIO
CWE: CWE-16 — Configuration
Componente afetado: app.json — ausência de configuração de orientação para todas as telas
```

**Causa raiz:**
O `app.json` define `"orientation": "portrait"` apenas no nível do app. Em expo-router, telas individuais podem sobrescrever a orientação via `Stack.Screen options`. A ausência de bloqueio explícito de orientação em paisagem pode causar re-renderização de componentes em dimensões inesperadas, potencialmente expondo dados fora do viewport visível ou causando comportamento inesperado em `KeyboardAvoidingView` nas telas de autenticação.

Adicionalmente, o `app.json` não configura `android.softwareKeyboardLayoutMode`, que pode causar comportamento inconsistente entre versões do Android.

**Evidência:**
```json
// app.json:
{
  "expo": {
    "orientation": "portrait",  // ✅ definido globalmente
    "android": {
      // ← sem "softwareKeyboardLayoutMode": "pan" ou "resize"
    }
  }
}

// app/(app)/_layout.tsx:
<Stack screenOptions={{ ... }}>
  // ← sem lockOrientation em opções das telas
  // expo-router permite sobrescrita por tela individual
```

**Impacto (CIA):**
- Confidencialidade: **Baixo** — risco de UX em orientação incorreta
- Integridade: **Médio** — estado de formulário pode ser reiniciado em mudança de orientação
- Disponibilidade: **Médio** — layout quebrado em landscape pode impedir interação

**Recomendação:**
```json
// app.json — adicionar configuração de teclado Android:
{
  "expo": {
    "orientation": "portrait",
    "android": {
      "package": "com.prioriza.app",
      "allowBackup": false,
      "softwareKeyboardLayoutMode": "pan"
    }
  }
}
```

```
Prazo sugerido: Médio prazo
Status: Pendente
```

---

### VULN-M8-003

```
ID: VULN-M8-003
Categoria OWASP: M8 — Security Misconfiguration
Severidade: MÉDIO
CWE: CWE-16 — Configuration
Componente afetado: app.json — ausência de configuração explícita de expo-updates
```

**Causa raiz:**
O Expo SDK 54 inclui `expo-updates` no build de produção por padrão, com verificação automática de atualizações em background. O `app.json` não define o bloco `"updates"`, o que significa que o comportamento é controlado por defaults internos do SDK, incluindo: canal de update, frequência de verificação e fallback em caso de falha. A ausência de configuração explícita é uma misconfiguration por omissão — o comportamento pode mudar entre versões do Expo SDK sem aviso.

**Evidência:**
```json
// app.json — estado atual (sem configuração de updates):
{
  "expo": {
    "name": "Prioriza",
    "version": "1.0.0"
    // ← sem "updates": { "enabled": true/false, "checkAutomatically": "..." }
    // ← sem "runtimeVersion": { "policy": "appVersion" }
  }
}

// Default do Expo SDK 54 quando "updates" está ausente:
// - enabled: true em builds de produção
// - checkAutomatically: "ON_LOAD"
// - fallbackToCacheTimeout: 0 (usa cache imediatamente se disponível)
// - sem code signing configurado
```

**Impacto (CIA):**
- Confidencialidade: **Baixo**
- Integridade: **Médio** — atualização automática sem code signing (ver VULN-M5-002)
- Disponibilidade: **Médio** — atualização defeituosa pode quebrar o app silenciosamente

**Recomendação:**
Tornar a configuração de updates explícita:

```json
// app.json
{
  "expo": {
    "updates": {
      "enabled": true,
      "checkAutomatically": "ON_LOAD",
      "fallbackToCacheTimeout": 3000
    },
    "runtimeVersion": {
      "policy": "appVersion"
    }
  }
}
```

```
Prazo sugerido: Médio prazo
Status: Pendente
```

---

### VULN-M8-004

```
ID: VULN-M8-004
Categoria OWASP: M8 — Security Misconfiguration
Severidade: BAIXO
CWE: CWE-16 — Configuration
Componente afetado: app.json — supportsTablet não definido para iOS
```

**Causa raiz:**
O `app.json` define `"supportsTablet": false` para iOS, o que é correto. Porém, não há configuração equivalente para Android (`requiresFullscreen: true` ou configuração de `tablet` no `adaptiveIcon`). Em tablets Android, a aplicação pode ser exibida em modo landscape por padrão mesmo com `"orientation": "portrait"`, dependendo da versão do Android e fabricante do dispositivo. Layouts projetados para portrait podem apresentar overflow ou componentes inacessíveis.

**Evidência:**
```json
// app.json:
{
  "expo": {
    "ios": {
      "supportsTablet": false  // ✅ iOS: tablets bloqueados
    },
    "android": {
      // ← sem "requiresFullscreen": true
      // ← sem configuração específica para tablets Android
    }
  }
}
```

**Impacto (CIA):**
- Confidencialidade: **Baixo**
- Integridade: **Baixo**
- Disponibilidade: **Baixo** — apenas problemas de layout em tablets Android

**Recomendação:**
```json
// app.json:
{
  "expo": {
    "android": {
      "requiresFullscreen": true
    }
  }
}
```

```
Prazo sugerido: Baixo
Status: Pendente
```

---

### VULN-M8-005

```
ID: VULN-M8-005
Categoria OWASP: M8 — Security Misconfiguration
Severidade: BAIXO
CWE: CWE-16 — Configuration
Componente afetado: .gitignore — ausência no repositório
```

**Causa raiz:**
O repositório não possui arquivo `.gitignore` commitado (verificado no git status: `?? .gitignore`). A ausência de um `.gitignore` adequado significa que arquivos sensíveis — como `*.env`, chaves de build, diretórios `node_modules/` e arquivos de log — podem ser acidentalmente commitados. Adicionalmente, o arquivo `package-lock.json` aparece como untracked, o que pode causar builds não reprodutíveis.

**Evidência:**
```
# git status mostra:
?? .gitignore         ← sem gitignore commitado
?? package-lock.json  ← lockfile não rastreado

# Arquivos em risco de commit acidental se gitignore ausente:
# - .env, .env.local, .env.production (segredos)
# - node_modules/ (dependências — nunca devem ser commitadas)
# - .expo/ (cache do Expo)
# - *.keystore (chaves Android de assinatura)
# - GoogleService-Info.plist (não presente, mas pode ser adicionado)
```

**Impacto (CIA):**
- Confidencialidade: **Médio** — risco de commit de segredos (se .env for criado futuramente)
- Integridade: **Baixo**
- Disponibilidade: **Baixo**

**Recomendação:**
Commitar imediatamente um `.gitignore` abrangente para projetos React Native / Expo:

```gitignore
# Dependencies
node_modules/
.pnp
.pnp.js

# Expo
.expo/
dist/
web-build/
expo-env.d.ts

# Native
*.orig.*
*.jks
*.p8
*.p12
*.key
*.mobileprovision
*.orig.*

# Environment secrets
.env
.env.local
.env.development.local
.env.test.local
.env.production.local
.env.*

# Build
android/build/
android/.gradle/
ios/Pods/
ios/build/
*.ipa
*.apk

# OS
.DS_Store
Thumbs.db

# Logs
*.log
npm-debug.log*

# Tests
coverage/
```

```
Prazo sugerido: Imediato (risco de vazamento de segredos)
Status: Pendente
```

---

## VERIFICAÇÕES NEGATIVAS (sem achados)

| Verificação | Resultado |
|---|---|
| API keys ou tokens em app.json | ✅ Nenhum encontrado |
| Firebase / Google Services config com secrets | ✅ Nenhum Firebase configurado |
| Permissões de câmera, localização, contatos no app.json | ✅ Nenhuma permissão desnecessária declarada |
| `expo-dev-client` em build de produção | ✅ Não instalado |
| Metro bundler em modo dev exposto em produção | ✅ N/A — Expo desabilita Metro em builds de produção |
| Flipper ou ferramentas de debug habilitadas | ✅ Não configurados |
| Permissão `READ_EXTERNAL_STORAGE` / `WRITE_EXTERNAL_STORAGE` | ✅ Não declaradas — app usa armazenamento interno |
| `usesCleartextTraffic` = true no Android | ✅ Não configurado (default false em Android 9+) |
| Certificado de debug em build de produção | ✅ EAS Build usa certificados de produção automaticamente |

---

## PLANO DE REMEDIAÇÃO

**Prioridade 1 — Imediato (1-2 linhas de configuração, zero risco de regressão):**

VULN-M8-001 — Adicionar `"allowBackup": false` ao bloco `android` no `app.json`. Estimativa: 2 minutos.

VULN-M8-005 — Criar e commitar `.gitignore` para o projeto React Native/Expo. Estimativa: 5 minutos.

**Prioridade 2 — Médio prazo (antes de build para produção):**

VULN-M8-003 — Adicionar bloco `"updates"` explícito no `app.json` com `runtimeVersion`.

VULN-M8-002 — Adicionar `softwareKeyboardLayoutMode` no `app.json`.

**Prioridade 3 — Baixo prazo:**

VULN-M8-004 — Adicionar `requiresFullscreen: true` para Android no `app.json`.

**Resumo do risco M8:**
```
Estado atual: Alto: 1 | Médio: 2 | Baixo: 2 (5 total)
Vulnerabilidade crítica imediata: allowBackup=true (default) expõe banco SQLite via ADB
Correção imediata: 1 linha no app.json → "allowBackup": false
```
