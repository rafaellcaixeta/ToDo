# RELATÓRIO DE DIAGNÓSTICO DE SEGURANÇA — BINARY PROTECTIONS (OWASP M7)

```
Aplicação: Prioriza                           Versão: 1.0.0     Data: 16/06/2026
Auditor: Análise Estática (Claude Sonnet 4.6) Escopo: OWASP Mobile Top 10 — M7
Referência: OWASP Mobile Top 10 2024 — M7: Insufficient Binary Protections
```

---

## SUMÁRIO EXECUTIVO

| Severidade  | Quantidade |
|-------------|-----------|
| Crítico     | 0         |
| Alto        | 0         |
| Médio       | 2         |
| Baixo       | 2         |
| **Total**   | **4**     |

**Score geral de risco: Médio**

> Contexto importante: o Prioriza utiliza o **Expo Managed Workflow** com o engine **Hermes** (JavaScript compilado para bytecode). Isso oferece proteções binárias nativas automáticas que seriam inexistentes em projetos com JSC (JavaScriptCore):
>
> - **Hermes bytecode** (`.hbc`): o bundle JS é compilado para bytecode Hermes antes do empacotamento no APK/IPA. O bytecode não é JavaScript legível — seria necessário um disassembler Hermes específico para reverter o código.
> - **Metro bundler** com `--minify` em produção: variáveis e funções são ofuscadas (nomes curtos), eliminando dead code e comentários.
> - **APK/IPA assinado** pelo EAS Build: integridade verificada pelo sistema operacional antes da instalação.
>
> Os achados abaixo representam lacunas de proteção residuais após considerar estas proteções automáticas.

---

## ACHADOS

---

### VULN-M7-001

```
ID: VULN-M7-001
Categoria OWASP: M7 — Insufficient Binary Protections
Severidade: MÉDIO
CWE: CWE-656 — Reliance on Security Through Obscurity
Componente afetado: babel.config.js + metro.config.js — ausência de ofuscação adicional
```

**Causa raiz:**
O build de produção usa apenas a compilação Hermes e o minify padrão do Metro. Não há ofuscação adicional de strings, nomes de funções nem da lógica de autenticação. Em Expo Managed Workflow, o bundle JavaScript final (antes da compilação Hermes) pode ser extraído de um APK com ferramentas padrão (`apktool`, `jadx`). Um atacante com o APK pode executar o bundle no modo de desenvolvimento do Hermes, que mantém nomes de variáveis e stack traces legíveis.

O código mais crítico exposto inclui a lógica de hash de senha (`gerarHash`), o nome da chave de sessão (`prioriza_usuario_id`), os nomes das tabelas SQLite (`usuarios`, `tarefas`) e os nomes de colunas.

**Evidência:**
```javascript
// babel.config.js — configuração atual:
module.exports = function (api) {
  api.cache(true)
  return {
    presets: ['babel-preset-expo'],
    // ← sem plugins de ofuscação (ex: babel-plugin-obfuscator)
  }
}

// metro.config.js — sem serializer customizado de ofuscação

// Código sensível exposto em bundle não ofuscado:
// src/servicos/autenticacaoServico.ts:
//   async function gerarHash(senha: string) → nome de função exposto
//   Crypto.CryptoDigestAlgorithm.SHA256 → algoritmo exposto (facilita ataque)

// src/contextos/AutenticacaoContexto.tsx:
//   const CHAVE_SESSAO = 'prioriza_usuario_id' → chave do SecureStore exposta
```

**Impacto (CIA):**
- Confidencialidade: **Médio** — lógica de autenticação e nomes de chaves expostos facilitam ataques direcionados
- Integridade: **Médio** — engenharia reversa do bundle permite entender e replicar a lógica de negócio
- Disponibilidade: **Baixo**

**Vetor de ataque:**
Atacante obtém o APK (Google Play, APK mirror ou acesso físico ao dispositivo). Extrai o bundle com `apktool d app.apk` → abre o arquivo `assets/index.android.bundle` → lê a lógica de autenticação, identifica que o hash é SHA-256 sem salt, extrai o nome da tabela SQLite e planeja ataque ao banco com conhecimento completo do schema.

**Recomendação:**
Para produção, adicionar ofuscação de strings com `babel-plugin-transform-inline-environment-variables` e considerar `react-native-obfuscating-transformer` para ofuscação adicional:

```javascript
// babel.config.js — adicionar ofuscação de produção:
module.exports = function (api) {
  api.cache(true)
  const isProduction = process.env.NODE_ENV === 'production'
  return {
    presets: ['babel-preset-expo'],
    plugins: isProduction ? [
      'transform-inline-environment-variables',
      // considerar: 'react-native-obfuscating-transformer'
    ] : [],
  }
}
```

A proteção mais efetiva é, no entanto, corrigir as vulnerabilidades de criptografia (VULN-M1-001, VULN-M10-001) para que o conhecimento do algoritmo não seja suficiente para o ataque.

```
Prazo sugerido: Médio prazo (antes de publicação nas stores)
Status: Pendente
```

---

### VULN-M7-002

```
ID: VULN-M7-002
Categoria OWASP: M7 — Insufficient Binary Protections
Severidade: MÉDIO
CWE: CWE-250 — Execution with Unnecessary Privileges / CWE-693 — Protection Mechanism Failure
Componente afetado: src/ — ausência de detecção de root/jailbreak
```

**Causa raiz:**
A aplicação não detecta se está sendo executada em um dispositivo com root (Android) ou jailbreak (iOS). Em dispositivos com root, o banco SQLite `prioriza.db` (armazenado em `/data/data/com.prioriza.app/databases/`) é diretamente acessível sem qualquer barreira adicional. Combinado com a ausência de criptografia do banco (VULN-M9-001) e o hash de senha SHA-256 sem salt (VULN-M1-001), um atacante com root pode:
1. Copiar o banco inteiro (`adb shell su -c cat /data/data/.../prioriza.db > /sdcard/`)
2. Extrair todos os e-mails e hashes de senha
3. Realizar ataque offline de dicionário sobre os hashes em segundos

**Evidência:**
```
Verificação em src/ e app/ — não encontrado:
  ❌ expo-device (Device.isRooted)
  ❌ react-native-jail-monkey
  ❌ react-native-root-beer
  ❌ @guardsquare/react-native-device-fingerprint
  ❌ Nenhuma checagem de ambiente de execução

// Expo não inclui detecção de root/jailbreak por padrão
// expo-device oferece Device.isRooted mas não é usado no projeto

// Caminho do banco em Android com root:
// /data/data/com.prioriza.app/databases/prioriza.db
// ← acessível via: adb shell su -c "cp /data/data/.../prioriza.db /sdcard/"
```

**Impacto (CIA):**
- Confidencialidade: **Alto** — todos os dados de todos os usuários do dispositivo expostos
- Integridade: **Médio** — banco pode ser modificado diretamente
- Disponibilidade: **Baixo**

**Vetor de ataque:**
Dispositivo Android com Magisk (root) + ADB habilitado. Atacante conecta via USB, executa:
```bash
adb shell su -c "cp /data/data/com.prioriza.app/databases/prioriza.db /sdcard/prioriza.db"
adb pull /sdcard/prioriza.db ./prioriza.db
# Abre com sqlite3 ou DB Browser for SQLite
# SELECT * FROM usuarios;  → nome, email, senha_hash de todos os usuários
# hashcat prioriza_hashes.txt wordlist.txt  → quebra SHA-256 em segundos
```

**Recomendação:**
Adicionar detecção de root usando `expo-device` (já disponível como dependência transitiva do Expo SDK):

```typescript
// src/utils/segurancaDispositivo.ts
import * as Device from 'expo-device'

export async function verificarSegurancaDispositivo(): Promise<boolean> {
  if (__DEV__) return true  // não bloquear em desenvolvimento
  if (Device.isDevice && await Device.isRootedExperimentalAsync()) {
    // Alertar usuário e/ou desabilitar funcionalidades críticas
    return false
  }
  return true
}
```

```
Prazo sugerido: Médio prazo
Status: Pendente
```

---

### VULN-M7-003

```
ID: VULN-M7-003
Categoria OWASP: M7 — Insufficient Binary Protections
Severidade: BAIXO
CWE: CWE-200 — Exposure of Sensitive Information to an Unauthorized Actor
Componente afetado: app/ — ausência de FLAG_SECURE nas telas da área autenticada
```

**Causa raiz:**
As telas da área autenticada (lista de tarefas, histórico, detalhes de tarefa) não definem a flag `FLAG_SECURE` (Android) ou equivalente em iOS. Isso permite que o sistema operacional inclua screenshots das telas nas miniaturas do app switcher e que aplicações de screencasting/gravação de tela capturem o conteúdo. Um aplicativo malicioso com permissão `RECORD_AUDIO` + overlay pode capturar telas via `MediaProjection` API sem interação do usuário.

**Evidência:**
```
Arquivos verificados — sem proteção de tela:
  app/(app)/(tabs)/index.tsx       — lista de tarefas: sem FLAG_SECURE
  app/(app)/(tabs)/historico.tsx   — histórico: sem FLAG_SECURE
  app/(app)/tarefas/[id].tsx       — detalhes/edição: sem FLAG_SECURE
  app/_layout.tsx                  — layout raiz: sem windowSecureFlag

// Expo não configura FLAG_SECURE por padrão
// Em React Native, a solução é via app.json ou plugin nativo:
// Para Expo Managed: requer plugin customizado de configuração
```

**Impacto (CIA):**
- Confidencialidade: **Baixo** — conteúdo das tarefas visível em app switcher e capturas de tela
- Integridade: **Baixo**
- Disponibilidade: **Baixo**

**Recomendação:**
Criar um plugin de configuração Expo para habilitar `FLAG_SECURE`:

```javascript
// plugins/withSecureScreen.js
const { withAndroidManifest } = require('@expo/config-plugins')

module.exports = function withSecureScreen(config) {
  return withAndroidManifest(config, async (config) => {
    const mainActivity = config.modResults.manifest.application[0].activity
      .find(a => a.$['android:name'] === '.MainActivity')
    if (mainActivity) {
      mainActivity.$['android:windowSoftInputMode'] = 'adjustResize'
      // FLAG_SECURE via theme ou programaticamente no MainActivity.java
    }
    return config
  })
}
```

Alternativamente, usar `expo-screen-capture` (pacote de terceiros) que fornece API React Native para habilitar/desabilitar captura de tela por tela.

```
Prazo sugerido: Baixo — pós-MVP
Status: Pendente
```

---

### VULN-M7-004

```
ID: VULN-M7-004
Categoria OWASP: M7 — Insufficient Binary Protections
Severidade: BAIXO
CWE: CWE-489 — Active Debug Code
Componente afetado: app.json — ausência de flag explícita de desabilitação de debug
```

**Causa raiz:**
O `app.json` não desabilita explicitamente o modo de depuração para builds de produção. Embora o EAS Build desabilite automaticamente `android:debuggable="false"` para builds de produção, a ausência de configuração explícita significa que builds de `expo start` (desenvolvimento) e builds ad-hoc podem ser depuráveis. Um build depurável permite que atacantes com `adb` inspecionem a memória da aplicação, definam breakpoints e leiam valores em tempo de execução (incluindo a senha em plain text antes do hash).

**Evidência:**
```json
// app.json — sem configuração explícita de debuggable:
{
  "expo": {
    "android": {
      "package": "com.prioriza.app"
      // ↑ sem "buildProperties" ou configuração de debug
    }
  }
}

// Builds de desenvolvimento (expo start) são sempre depuráveis por design
// Builds EAS de produção (profile "production") desabilitam debuggable automaticamente
// Builds EAS de desenvolvimento (profile "development") são depuráveis — risco se distribuídos
```

**Impacto (CIA):**
- Confidencialidade: **Baixo** — aplicável apenas a builds de desenvolvimento distribuídos
- Integridade: **Baixo**
- Disponibilidade: **Baixo**

**Recomendação:**
Documentar explicitamente o perfil de build de produção no `eas.json`:

```json
// eas.json
{
  "build": {
    "production": {
      "android": {
        "buildType": "apk",
        "gradleCommand": ":app:assembleRelease"
      },
      "env": {
        "EXPO_PUBLIC_ENV": "production"
      }
    },
    "development": {
      "developmentClient": true,
      "distribution": "internal"
    }
  }
}
```

```
Prazo sugerido: Baixo — documentação de processo de build
Status: Pendente
```

---

## VERIFICAÇÕES NEGATIVAS (sem achados)

| Verificação | Resultado |
|---|---|
| JavaScript engine | ✅ Hermes habilitado (bytecode compilado, não JS legível em produção) |
| Minificação em produção | ✅ Metro bundler com `--minify` por padrão no build de produção |
| Code signing do APK/IPA | ✅ EAS Build assina automaticamente com certificados gerenciados |
| Secrets hardcoded no bundle JS | ✅ Nenhum token, API key ou secret encontrado em `src/` |
| Chaves criptográficas hardcoded | ✅ Nenhuma chave AES/RSA hardcoded — apenas algoritmos referenciados |
| `__DEV__` em código de produção | ✅ Expo remove `__DEV__` = false e dead code em builds de produção |
| Dependências nativas modificadas (tampering) | ✅ N/A — Expo Managed Workflow sem módulos nativos customizados |
| Anti-tamper de bundle (checksum) | ⚠️ Não implementado, mas mitigado pela assinatura do APK pelo OS |

---

## PLANO DE REMEDIAÇÃO

**Prioridade 1 — Médio prazo (antes de publicação nas stores):**

VULN-M7-001 — Adicionar ofuscação básica no `babel.config.js` para builds de produção. Estimativa: 1 hora de configuração + teste.

VULN-M7-002 — Integrar `expo-device` para detecção de root e exibir aviso ao usuário (não bloquear — apenas alertar). Estimativa: 1 hora.

**Prioridade 2 — Baixo prazo:**

VULN-M7-003 — Adicionar `expo-screen-capture` e desabilitar screenshots nas telas da área autenticada.
VULN-M7-004 — Criar `eas.json` com perfis `production` e `development` documentados.

**Nota sobre Hermes:**
A adoção do Hermes engine pelo Expo SDK 54 é a proteção binária mais significativa do projeto. O bytecode Hermes é consideravelmente mais difícil de reverter do que JavaScript minificado. As vulnerabilidades documentadas acima assumem que um atacante com motivação suficiente pode superar essa barreira — o que é correto para projetos de alta criticidade, mas improvável para um app de gerenciamento de tarefas pessoal.

**Resumo do risco M7:**
```
Estado atual: Médio: 2 | Baixo: 2 (4 total)
Proteção automática: Hermes bytecode + Metro minify + EAS code signing
Risco dominante: ausência de detecção de root (dispositivos comprometidos)
```
