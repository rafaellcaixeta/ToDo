# RELATÓRIO DE DIAGNÓSTICO DE SEGURANÇA — INSECURE COMMUNICATION (OWASP M5)

```
Aplicação: Prioriza                           Versão: 1.0.0     Data: 16/06/2026
Auditor: Análise Estática (Claude Sonnet 4.6) Escopo: OWASP Mobile Top 10 — M5
Referência: OWASP Mobile Top 10 2024 — M5: Insecure Communication
```

---

## SUMÁRIO EXECUTIVO

| Severidade  | Quantidade |
|-------------|-----------|
| Crítico     | 0         |
| Alto        | 0         |
| Médio       | 2         |
| Baixo       | 1         |
| **Total**   | **3**     |

**Score geral de risco: Baixo**

> Contexto fundamental: a aplicação Prioriza é **100% offline**. Não existe backend, API REST, GraphQL, WebSocket ou qualquer chamada de rede originada pelo código da aplicação (`src/`). Todos os dados persistem localmente no dispositivo via `expo-sqlite`. Isso elimina as ameaças mais críticas de M5: interceptação TLS, ataques MITM em APIs, certificate pinning bypass e exposição de dados em trânsito. O risco residual é limitado a canais de comunicação indiretos controlados pelo runtime Expo (OTA updates) e à configuração de segurança de rede do manifesto Android.

---

## ACHADOS

---

### VULN-M5-001

```
ID: VULN-M5-001
Categoria OWASP: M5 — Insecure Communication
Severidade: MÉDIO
CWE: CWE-319 — Cleartext Transmission of Sensitive Information
Componente afetado: app.json — ausência de configuração de networkSecurityConfig (Android)
```

**Causa raiz:**
O `app.json` não define uma `networkSecurityConfig` para Android nem uma entrada `NSAppTransportSecurity` para iOS. No Expo Managed Workflow, o AndroidManifest gerado utiliza os defaults do Android SDK: em Android 9+, cleartext HTTP é bloqueado por padrão (proteção nativa). Contudo, a ausência de configuração explícita significa que o comportamento depende da versão do Android e do SDK alvo, sem garantia documentada. Se o `targetSdkVersion` for rebaixado (ex: por dependência antiga do Expo), o bloqueio de cleartext pode ser silenciosamente desativado.

**Evidência:**
```json
// app.json — ausência de networkSecurityConfig
{
  "expo": {
    "android": {
      "adaptiveIcon": { ... },
      "package": "com.prioriza.app"
      // ↑ sem "allowBackup", sem "networkSecurityConfig"
    },
    "ios": {
      "supportsTablet": false,
      "bundleIdentifier": "com.prioriza.app"
      // ↑ sem "NSAppTransportSecurity" (ATS)
    }
  }
}

// Expo runtime realiza chamadas HTTPS para:
// - EAS Update (atualizações OTA): https://u.expo.dev/...
// - Expo Go (dev): https://api.expo.dev/...
// Estas URLs usam HTTPS, mas não há pinning configurado.
```

**Impacto (CIA):**
- Confidencialidade: **Baixo** — app não transmite dados de usuário via rede
- Integridade: **Médio** — OTA updates sem pinning permitem MITM de atualizações de código
- Disponibilidade: **Baixo**

**Vetor de ataque:**
Um atacante em posição de MITM (ex: rede Wi-Fi pública) intercede nas chamadas de OTA update do Expo. Sem pinning de certificado, um certificado root comprometido ou um proxy corporativo transparente pode servir um bundle malicioso como atualização legítima. O bundle é executado com os mesmos privilégios da aplicação original.

**Recomendação:**
Adicionar política explícita de segurança de rede no `app.json`:

```json
// app.json — adicionar ao bloco "android":
{
  "expo": {
    "android": {
      "package": "com.prioriza.app",
      "blocksExternalCleartext": true
    }
  }
}
```

Para produção com EAS, habilitar code signing nas OTA updates:

```bash
# Gerar chave para assinar updates OTA:
eas update:configure
# Em eas.json, configurar:
# "channel": "production", "codeSigningCertificatePath": "..."
```

```
Prazo sugerido: Médio prazo (antes de release)
Status: Pendente
```

---

### VULN-M5-002

```
ID: VULN-M5-002
Categoria OWASP: M5 — Insecure Communication
Severidade: MÉDIO
CWE: CWE-295 — Improper Certificate Validation
Componente afetado: app.json + expo-updates (implícito no SDK Expo 54)
```

**Causa raiz:**
O Expo SDK 54 inclui `expo-updates` por padrão, que realiza verificações periódicas de novas versões do bundle JavaScript via chamadas HTTPS para os servidores EAS (anteriormente `api.expo.dev`). Essas chamadas não utilizam certificate pinning — dependem exclusivamente da PKI do sistema operacional para validar o certificado do servidor. Em dispositivos com CAs corporativas ou root kits instalados, a validade do certificado pode ser falseada. Adicionalmente, o app está configurado com `"updates": {}` ausente no `app.json`, o que ativa o comportamento padrão de verificação automática em background.

**Evidência:**
```json
// app.json — sem configuração explícita de updates:
{
  "expo": {
    "name": "Prioriza",
    "version": "1.0.0"
    // ↑ sem "updates": { "enabled": false } ou configuração de code signing
    // Expo SDK 54 habilita expo-updates por padrão no build de produção
  }
}

// package.json — expo-updates não está listado explicitamente,
// mas é incluído automaticamente pelo Expo SDK 54 no build nativo
```

**Impacto (CIA):**
- Confidencialidade: **Baixo** — checks de update não enviam dados de usuário
- Integridade: **Alto** (teórico) — bundle malicioso servido como atualização executaria código arbitrário
- Disponibilidade: **Baixo**

**Vetor de ataque:**
Em ambiente corporativo com CA raiz instalada no dispositivo, ou em dispositivo com root onde CAs adicionais foram instaladas, um proxy MITM pode servir um bundle JS adulterado em resposta a uma chamada de verificação de update. Sem verificação de assinatura do bundle (`expo-updates` code signing desabilitado por padrão), o runtime aceita e executa o bundle malicioso.

**Recomendação:**
Configurar explicitamente o comportamento de updates em `app.json` e habilitar code signing para produção:

```json
// app.json — desabilitar updates automáticos em desenvolvimento:
{
  "expo": {
    "updates": {
      "enabled": true,
      "checkAutomatically": "ON_LOAD",
      "codeSigningCertificate": "keys/certificate.pem",
      "codeSigningMetadata": {
        "keyid": "main",
        "alg": "rsa-v1_5-sha256"
      }
    }
  }
}
```

```bash
# Gerar par de chaves para code signing:
npx expo-updates codesigning:generate \
  --key-output-directory keys \
  --certificate-output-directory keys \
  --certificate-validity-duration-years 10 \
  --certificate-common-name "Prioriza"
```

```
Prazo sugerido: Médio prazo (antes de release em produção)
Status: Pendente
```

---

### VULN-M5-003

```
ID: VULN-M5-003
Categoria OWASP: M5 — Insecure Communication
Severidade: BAIXO
CWE: CWE-939 — Improper Authorization in Handler for Custom URL Scheme
Componente afetado: app.json — scheme "prioriza" (linha 7)
```

**Causa raiz:**
O URL scheme customizado `prioriza://` registrado em `app.json` pode ser registrado por qualquer outra aplicação instalada no dispositivo Android (Android não aplica exclusividade de custom schemes). Uma aplicação maliciosa que registra o mesmo scheme pode interceptar deep links destinados ao Prioriza. Embora o impacto seja limitado (o Prioriza não transmite dados sensíveis via deep link e não possui parâmetros de autenticação na URL), a ausência de verificação criptográfica de origem do deep link é uma fraqueza documentável.

**Evidência:**
```json
// app.json — linha 7
"scheme": "prioriza"
// ← qualquer app Android pode registrar "prioriza://" e interceptar links
// Em iOS, Apple aplica first-registered-wins; em Android, o usuário escolhe o handler
```

**Impacto (CIA):**
- Confidencialidade: **Baixo** — deep links apenas navegam para rotas internas (sem tokens/senhas na URL)
- Integridade: **Baixo** — app alvo (Prioriza) não é aberto; usuário pode ser redirecionado para app malicioso
- Disponibilidade: **Baixo** — UX degradada por ambiguidade de handler

**Recomendação:**
Para Android, migrar de custom scheme para Android App Links (HTTPS + Digital Asset Links):

```json
// app.json — adicionar ao bloco "android":
{
  "expo": {
    "android": {
      "intentFilters": [
        {
          "action": "VIEW",
          "autoVerify": true,
          "data": [{ "scheme": "https", "host": "prioriza.app", "pathPrefix": "/" }],
          "category": ["BROWSABLE", "DEFAULT"]
        }
      ]
    }
  }
}
```

Para iOS, o universal links via Associated Domains oferece proteção equivalente. O custom scheme `prioriza://` pode ser mantido como fallback para desenvolvimento local.

```
Prazo sugerido: Baixo — aplicável apenas se o app for publicado nas stores
Status: Pendente
```

---

## VERIFICAÇÕES NEGATIVAS (sem achados)

| Verificação | Resultado |
|---|---|
| Chamadas HTTP (cleartext) no código da aplicação | ✅ Zero chamadas fetch/axios/XHR em `src/` |
| Transmissão de senhas ou tokens via rede | ✅ Autenticação é 100% local (SQLite) — nenhum dado enviado |
| Certificate pinning necessário (API própria) | ✅ N/A — sem API backend |
| Dados de usuário em logs de rede | ✅ N/A — sem comunicação de rede com dados de usuário |
| WebSockets sem TLS (ws://) | ✅ Nenhum WebSocket utilizado |
| URLs hardcoded com HTTP | ✅ Nenhuma URL HTTP hardcoded em `src/` |
| Dados sensíveis em query parameters de URL | ✅ Deep links usam apenas IDs de rota, sem dados sensíveis |
| Analytics/crash reporting com transmissão de PII | ✅ Nenhum SDK de analytics (Firebase, Amplitude, Sentry) instalado |
| Sincronização de backup em nuvem | ✅ Nenhuma integração com iCloud Drive ou Google Drive |
| Proxy de depuração detectável em produção (Flipper) | ✅ Flipper não está configurado; desabilitado por padrão no Expo Managed |

---

## PLANO DE REMEDIAÇÃO

**Prioridade 1 — Médio prazo (antes de publicação nas stores):**

VULN-M5-001 + VULN-M5-002 — Habilitar `blocksExternalCleartext: true` no `app.json` e configurar OTA code signing via `eas update:configure`. As duas correções são declarativas (apenas configuração, zero código TypeScript alterado) e podem ser aplicadas juntas em 30 minutos.

**Prioridade 2 — Baixo prazo:**

VULN-M5-003 — Avaliar adoção de Android App Links e iOS Universal Links se o app for publicado nas stores oficiais. Requer criação de arquivo `/.well-known/assetlinks.json` em domínio próprio.

**Resumo do risco M5:**
```
Estado atual: Médio: 2 | Baixo: 1 (3 total)
Risco dominante: ausência de code signing para OTA updates
Proteção fundamental: comunicação de dados de usuário = ZERO (app offline)
```
