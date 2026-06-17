# RELATÓRIO DE CORREÇÃO — OWASP M7 (Insufficient Binary Protections)

```
Aplicação: Prioriza                  Versão: 1.0.0     Data: 16/06/2026
Referência: relatorio-owasp-m7.md   Escopo: Correção de baixo risco (VULN-M7-004)
```

---

## RESUMO DAS CORREÇÕES APLICADAS

| ID          | Severidade | Arquivo criado/alterado | Status       |
|-------------|------------|-------------------------|--------------|
| VULN-M7-004 | Baixo      | eas.json (novo arquivo) | ✅ Corrigido |
| VULN-M7-001 | Médio      | babel.config.js         | ⏳ Pendente  |
| VULN-M7-002 | Médio      | src/ (detecção de root) | ⏳ Pendente  |
| VULN-M7-003 | Baixo      | app/_layout.tsx         | ⏳ Pendente  |

---

## DETALHAMENTO DA CORREÇÃO

---

### VULN-M7-004 — Ausência de configuração explícita de perfis de build

**Severidade:** Baixo | **CWE:** CWE-489

**Problema:**
O projeto não possuía `eas.json`, o arquivo de configuração do EAS Build (Expo Application Services). Sem ele, builds de produção e desenvolvimento não tinham perfis distintos, impossibilitando controle sobre: distribuição do APK, tipo de build (`apk` vs `app-bundle`), modo `developmentClient` e variáveis de ambiente por ambiente. Builds de desenvolvimento eventualmente distribuídos como se fossem produção eram o risco principal.

**Arquivo criado:** [eas.json](../../eas.json)

**Conteúdo:**
```json
{
  "cli": {
    "version": ">= 10.0.0"
  },
  "build": {
    "development": {
      "developmentClient": true,
      "distribution": "internal",
      "android": { "buildType": "apk" }
    },
    "preview": {
      "distribution": "internal",
      "android": { "buildType": "apk" }
    },
    "production": {
      "android": { "buildType": "app-bundle" }
    }
  },
  "submit": {
    "production": {}
  }
}
```

**Separação de ambientes:**

| Perfil | `developmentClient` | Distribuição | Build Android | Uso |
|---|---|---|---|---|
| `development` | ✅ true | internal | APK | Testes locais com Expo Dev Client |
| `preview` | ❌ false | internal | APK | Distribuição para testadores |
| `production` | ❌ false | store | App Bundle | Google Play Store |

**Impacto da correção:**
- Builds de produção agora usam `app-bundle` (obrigatório no Google Play e com melhor otimização)
- Builds de desenvolvimento são explicitamente marcados como `developmentClient: true` — nunca serão confundidos com produção
- Garante que `android:debuggable` seja `false` automaticamente no perfil `production`

**Por que é seguro:**
`eas.json` é apenas configuração declarativa de build — não altera nenhum código TypeScript, nenhuma lógica de negócio e não tem efeito em `expo start` (desenvolvimento local). Apenas afeta builds gerados pelo EAS Build na nuvem.

---

## VULNERABILIDADES PENDENTES (M7)

### VULN-M7-001 — Ausência de ofuscação adicional (MÉDIO — pendente)

Requer configuração de plugin de ofuscação no `babel.config.js`. A proteção existente (Hermes bytecode + Metro minify) já oferece barreira básica.

### VULN-M7-002 — Sem detecção de root/jailbreak (MÉDIO — pendente, prioridade)

Requer uso de `expo-device` para verificar `Device.isRootedExperimentalAsync()`. É a vulnerabilidade mais impactante do M7 — combinada com VULN-M9-001 (SQLite sem criptografia), root = acesso total aos dados.

### VULN-M7-003 — Sem proteção contra screenshots (BAIXO — pendente)

Requer `expo-screen-capture` ou plugin de configuração nativo. Pós-MVP.

---

## ESTADO ATUAL DE SEGURANÇA (M7)

```
Antes das correções:   Médio: 2 | Baixo: 2  (4 total)
Após esta iteração:    Médio: 2 | Baixo: 1  (3 pendentes)
```
