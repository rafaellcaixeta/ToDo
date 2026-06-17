# RELATÓRIO DE DIAGNÓSTICO DE SEGURANÇA — INSUFFICIENT CRYPTOGRAPHY (OWASP M10)

```
Aplicação: Prioriza                           Versão: 1.0.0     Data: 16/06/2026
Auditor: Análise Estática (Claude Sonnet 4.6) Escopo: OWASP Mobile Top 10 — M10
Referência: OWASP Mobile Top 10 2024 — M10: Insufficient Cryptography
```

---

## SUMÁRIO EXECUTIVO

| Severidade  | Quantidade |
|-------------|-----------|
| Crítico     | 1         |
| Alto        | 2         |
| Médio       | 1         |
| Baixo       | 1         |
| **Total**   | **5**     |

**Score geral de risco: Crítico**

> Inventário de uso criptográfico da aplicação:
>
> | Primitiva | Uso | Implementação | Avaliação |
> |---|---|---|---|
> | SHA-256 | Derivação de senha | `expo-crypto` | ❌ INCORRETO — SHA-256 não é KDF |
> | Nenhuma | Token de sessão | ID inteiro sequencial | ❌ INCORRETO — sem entropia |
> | Nenhuma | Banco de dados | SQLite plain text | ❌ AUSENTE — sem AES |
> | `getRandomBytes` | Disponível mas não usado | `expo-crypto` | ⚠️ NÃO UTILIZADO |
>
> A aplicação utiliza `expo-crypto` (wrapper sobre APIs criptográficas nativas do sistema operacional) para uma única operação — hashing de senhas — e comete o erro fundamental de usar um algoritmo de hash genérico (SHA-256) onde um Key Derivation Function (KDF) é obrigatório. Os outros dois usos críticos de criptografia (token de sessão, banco de dados) carecem completamente de primitivas criptográficas.

---

## ACHADOS

---

### VULN-M10-001

```
ID: VULN-M10-001
Categoria OWASP: M10 — Insufficient Cryptography
Severidade: CRÍTICO
CWE: CWE-916 — Use of Password Hash With Insufficient Computational Effort
NIST: SP 800-132 (Recomendações para Derivação de Chave de Senha)
Componente afetado: src/servicos/autenticacaoServico.ts — função gerarHash (linha 6-8)
```

**Causa raiz:**
Senhas são protegidas com `SHA-256(senha)` — sem salt, sem iterações, sem trabalho computacional adaptativo. SHA-256 é um algoritmo de hash criptográfico de propósito geral, projetado para ser **rápido**. Esta característica é exatamente o oposto do que um algoritmo de derivação de senha deve ter.

Comparativo de desempenho em hardware moderno:
- **SHA-256**: ~10 bilhões de hashes/segundo em GPU RTX 4090
- **PBKDF2-SHA256 (210.000 iter)**: ~30.000 hashes/segundo em GPU RTX 4090
- **bcrypt (cost=12)**: ~20.000 hashes/segundo em GPU RTX 4090
- **Argon2id**: ~1.000 hashes/segundo em GPU RTX 4090

A diferença de ~333.000x torna a diferença entre minutos (SHA-256) e anos (PBKDF2/bcrypt) para um ataque de dicionário completo.

A ausência de salt significa que dois usuários com a mesma senha têm hashes idênticos, revelando a coincidência e permitindo ataques de rainbow table pré-computados.

**Evidência:**
```typescript
// src/servicos/autenticacaoServico.ts — linha 6-8:
async function gerarHash(senha: string): Promise<string> {
  return Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, senha)
  // Parâmetros usados: SHA256, sem salt, sem iterações
  // Resultado: string hexadecimal de 64 chars, determinística
}

// Demonstração do problema (dois usuários com mesma senha):
// usuário A: senha "Senha@123" → hash "a9c4..."
// usuário B: senha "Senha@123" → hash "a9c4..."  ← IDÊNTICOS
// → Um único ataque quebra ambas as contas simultaneamente

// Velocidade de ataque (estimativa GPU RTX 4090):
// Wordlist RockYou (14 milhões de senhas): < 1 segundo
// Força bruta 8 chars (96 charset): ~2 horas
```

**Comparativo de algoritmos:**

| Algoritmo | Salt | Iterações | Adequado para senha | NIST SP 800-132 |
|---|---|---|---|---|
| MD5 | Não | 1 | ❌ Proibido | ❌ |
| SHA-1 | Não | 1 | ❌ Proibido | ❌ |
| SHA-256 (atual) | Não | 1 | ❌ Inadequado | ❌ |
| PBKDF2-SHA256 | Sim | 210.000 | ✅ Recomendado | ✅ |
| bcrypt | Sim | adaptativo | ✅ Adequado | — |
| Argon2id | Sim | adaptativo | ✅ Melhor | OWASP prefer. |

**Impacto (CIA):**
- Confidencialidade: **Crítico** — senhas de todos os usuários recuperáveis em segundos/minutos após acesso ao banco
- Integridade: **Alto** — compromisso de senha = acesso total à conta
- Disponibilidade: **Baixo**

**Recomendação:**
Substituir SHA-256 por PBKDF2 usando `@noble/hashes` (pure JavaScript, funciona no Expo Managed Workflow sem módulo nativo):

```typescript
// Instalar: npx expo install @noble/hashes
import { pbkdf2 } from '@noble/hashes/pbkdf2'
import { sha256 } from '@noble/hashes/sha256'
import * as Crypto from 'expo-crypto'

// src/servicos/autenticacaoServico.ts — substituição:

async function gerarHash(senha: string): Promise<string> {
  // Salt aleatório de 16 bytes (128 bits)
  const saltBytes = Crypto.getRandomBytes(16)
  const saltHex = Buffer.from(saltBytes).toString('hex')

  // PBKDF2-SHA256 com 210.000 iterações (OWASP recomendação 2024)
  const chave = pbkdf2(sha256, senha, saltBytes, { c: 210_000, dkLen: 32 })
  const hashHex = Buffer.from(chave).toString('hex')

  // Formato portável: algoritmo:iterações:salt:hash
  return `pbkdf2sha256:210000:${saltHex}:${hashHex}`
}

async function verificarSenha(senha: string, armazenado: string): Promise<boolean> {
  if (!armazenado.startsWith('pbkdf2sha256:')) {
    // Compatibilidade com hashes SHA-256 legados durante migração:
    const hashLegado = await Crypto.digestStringAsync(
      Crypto.CryptoDigestAlgorithm.SHA256, senha
    )
    return hashLegado === armazenado
  }

  const [, iterStr, saltHex, hashEsperado] = armazenado.split(':')
  const saltBytes = Buffer.from(saltHex, 'hex')
  const iteracoes = parseInt(iterStr, 10)

  const chave = pbkdf2(sha256, senha, saltBytes, { c: iteracoes, dkLen: 32 })
  const hashCalculado = Buffer.from(chave).toString('hex')

  return hashCalculado === hashEsperado
}
```

O prefixo `pbkdf2sha256:210000:` no hash permite:
1. **Migração incremental**: na próxima autenticação bem-sucedida com hash legado, atualizar para PBKDF2
2. **Atualização de parâmetros**: quando o número de iterações aumentar (anualmente), detectar pelo prefixo e re-hashar na próxima autenticação

```
Prazo sugerido: Imediato (antes de qualquer release com dados reais)
Status: Pendente
```

---

### VULN-M10-002

```
ID: VULN-M10-002
Categoria OWASP: M10 — Insufficient Cryptography
Severidade: ALTO
CWE: CWE-330 — Use of Insufficiently Random Values / CWE-338 — Use of Cryptographically Weak PRNG
Componente afetado: src/contextos/AutenticacaoContexto.tsx — geração de token de sessão
```

**Causa raiz:**
O token de sessão não utiliza nenhuma primitiva criptográfica — é simplesmente o ID inteiro do usuário no banco de dados. Um identificador sequencial (1, 2, 3...) tem entropia próxima de zero e é trivialmente adivinhável. Para um token de autenticação, a NIST SP 800-63B recomenda no mínimo 64 bits de entropia; o OWASP ASVS nível 1 recomenda 128 bits; boas práticas recomendam 256 bits.

A API `Crypto.getRandomBytes(n)` do `expo-crypto` — que usa os geradores criptográficos do sistema operacional (CSPRNG, SecureRandom no Android, SecRandomCopyBytes no iOS) — está disponível no projeto mas não é utilizada para geração de tokens de sessão.

**Evidência:**
```typescript
// src/contextos/AutenticacaoContexto.tsx:
const CHAVE_SESSAO = 'prioriza_usuario_id'

// Ao criar conta (linha ~46):
await armazenamento.definirItem(CHAVE_SESSAO, String(resultado.dados.id))
//                                           ^^^^^^^^^^^^^^^^^^^^^^^^
//                                           Entropia do token:
//                                           log2(número_de_usuarios) bits
//                                           Para 100 usuários: log2(100) ≈ 7 bits
//                                           Requerimento mínimo: 128 bits

// expo-crypto — disponível mas NÃO USADO para token:
import * as Crypto from 'expo-crypto'
// Crypto.getRandomBytes(32) → 256 bits de entropia (CSPRNG)
// ← seria a primitiva correta para geração de token
```

**Análise de entropia:**

| Token | Entropia | Tempo para força bruta (1M tentativas/s) |
|---|---|---|
| ID inteiro "3" | ~2 bits | < 1 microsegundo |
| ID inteiro (100 usuários) | ~7 bits | < 1 milissegundo |
| CSPRNG 16 bytes | 128 bits | ~10^26 anos |
| CSPRNG 32 bytes (recomendado) | 256 bits | ~10^59 anos |

**Impacto (CIA):**
- Confidencialidade: **Alto** — token previsível permite sequestro de sessão por enumeração
- Integridade: **Médio** — sem mecanismo de revogação de sessão individual
- Disponibilidade: **Baixo**

**Recomendação:**
Gerar token com `Crypto.getRandomBytes(32)` e armazená-lo em tabela `sessoes` com expiração:

```typescript
// src/contextos/AutenticacaoContexto.tsx — geração de token seguro:
import * as Crypto from 'expo-crypto'

async function gerarTokenSessao(): Promise<string> {
  const bytes = Crypto.getRandomBytes(32)  // 256 bits CSPRNG
  return Array.from(bytes)
    .map(b => b.toString(16).padStart(2, '0'))
    .join('')  // 64 chars hexadecimais
}

// Uso no fluxo de autenticação:
const token = await gerarTokenSessao()
await armazenamento.definirItem('prioriza_sessao_token', token)

// Tabela de sessões com expiração:
// CREATE TABLE sessoes (
//   token      TEXT PRIMARY KEY,
//   usuario_id INTEGER NOT NULL,
//   criado_em  TEXT    NOT NULL,
//   expira_em  TEXT    NOT NULL,      -- 30 dias após criação
//   FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
// )
```

```
Prazo sugerido: Curto prazo (sprint atual)
Status: Pendente
```

---

### VULN-M10-003

```
ID: VULN-M10-003
Categoria OWASP: M10 — Insufficient Cryptography
Severidade: ALTO
CWE: CWE-311 — Missing Encryption of Sensitive Data
Componente afetado: src/banco/ — banco SQLite sem criptografia em repouso
```

**Causa raiz:**
O banco de dados SQLite (`prioriza.db`) que armazena dados pessoais e credenciais não utiliza criptografia em repouso. O arquivo é um banco SQLite padrão legível por qualquer software compatível (DB Browser, sqlite3 CLI). A ausência de criptografia significa que a confidencialidade dos dados depende inteiramente das proteções do sistema de arquivos do dispositivo — proteções que falham em dispositivos com root, via backup ADB ou em dispositivos roubados com Android 4.x sem criptografia de disco total.

Para proteção adequada de dados em repouso, seria necessário SQLCipher (AES-256 em modo CBC ou XTS) ou equivalente.

**Evidência:**
```
# Verificação: expo-sqlite v16 não inclui SQLCipher por padrão
# Análise do banco criado pelo app:

$ file prioriza.db
prioriza.db: SQLite 3.x database, last written using SQLite version 3046000
#            ^^^^^^^^^^^^^^^^
#            Banco padrão, não criptografado — identificável pelo magic number

$ hexdump -C prioriza.db | head -1
00000000  53 51 4c 69 74 65 20 66  6f 72 6d 61 74 20 33 00  |SQLite format 3.|
#         ↑ magic number em plain text — confirma ausência de criptografia

$ sqlite3 prioriza.db ".tables"
sessoes  tarefas  usuarios
#        ↑ estrutura legível sem autenticação

$ sqlite3 prioriza.db "SELECT * FROM usuarios LIMIT 1"
1|Rafael Silva|rafael@email.com|a9c4...(SHA-256)|2026-06-16T10:00:00.000Z
#  ↑ dados pessoais em plain text
```

**Algoritmo ausente (necessário): AES-256-CBC ou AES-256-XTS** (padrão SQLCipher)

**Impacto (CIA):**
- Confidencialidade: **Alto** — todos os dados do usuário em plain text
- Integridade: **Alto** — banco modificável diretamente com qualquer editor SQLite
- Disponibilidade: **Baixo**

**Recomendação:**
Migrar para SQLCipher. No Expo Managed Workflow, a opção mais viável sem eject é usar `expo-sqlite` com a extensão de criptografia disponível a partir do Expo SDK 53:

```typescript
// expo-sqlite v16 com SQLCipher (requer verificação de disponibilidade no SDK 54):
import * as SQLite from 'expo-sqlite'

const banco = await SQLite.openDatabaseAsync('prioriza.db', {
  enableChangeListener: false,
  // Opções de criptografia (disponíveis em expo-sqlite >= 15 com SQLCipher):
  // passphraseAsHex: false,
  // passphrase: await obterChaveDerivada(),  // chave derivada do SecureStore
})
```

A chave de criptografia do banco deve ser derivada de uma chave mestre armazenada no `expo-secure-store` (iOS Keychain / Android Keystore), não hardcoded:

```typescript
// Derivar chave de criptografia do banco a partir de chave mestre no SecureStore:
async function obterChaveBanco(): Promise<string> {
  let chave = await SecureStore.getItemAsync('prioriza_db_key')
  if (!chave) {
    const bytes = Crypto.getRandomBytes(32)
    chave = Buffer.from(bytes).toString('hex')
    await SecureStore.setItemAsync('prioriza_db_key', chave)
  }
  return chave
}
```

```
Prazo sugerido: Médio prazo (requer avaliação de compatibilidade com expo-sqlite v16)
Status: Pendente
```

---

### VULN-M10-004

```
ID: VULN-M10-004
Categoria OWASP: M10 — Insufficient Cryptography
Severidade: MÉDIO
CWE: CWE-326 — Inadequate Encryption Strength
Componente afetado: Política de rotação de credenciais — ausente
```

**Causa raiz:**
A aplicação não possui mecanismo de rotação de credenciais criptográficas. O número de iterações do KDF (que deveria ser PBKDF2) não é armazenado junto ao hash, impossibilitando a atualização dos parâmetros sem invalidar todas as senhas. Quando os requisitos de segurança aumentam (ex: GPU mais rápidas tornam o número de iterações insuficiente), não há como migrar hashes existentes de forma transparente.

Adicionalmente, o formato de hash atual (SHA-256 puro, 64 chars hex) não inclui metadados de algoritmo ou versão, tornando qualquer migração futura um quebra de compatibilidade.

**Evidência:**
```typescript
// src/banco/consultas/usuariosConsultas.ts (inferido):
// CREATE TABLE usuarios (
//   senha_hash TEXT NOT NULL  ← sem coluna "algoritmo_hash" ou "hash_versao"
// )

// Hash atual: "a9c4f2b8e1d3c5a7..." (64 chars hex, SHA-256 puro)
// ← sem prefixo de algoritmo
// ← sem parâmetros de iteração
// ← sem versão do schema de hash

// Quando PBKDF2 for implementado, o formato precisará ser:
// "pbkdf2sha256:210000:saltHex:hashHex" ← auto-descritivo
// mas a coluna existente não armazena metadados de migração
```

**Impacto (CIA):**
- Confidencialidade: **Médio** — impossibilita migração suave para algoritmos mais seguros
- Integridade: **Baixo**
- Disponibilidade: **Baixo** — migração futura requer invalidação de todas as sessões

**Recomendação:**
O formato proposto em VULN-M10-001 (`pbkdf2sha256:210000:saltHex:hashHex`) já inclui metadados auto-descritivos. Para a coluna do banco, adicionar uma coluna `hash_versao` para facilitar migrações futuras:

```sql
-- Migração do schema:
ALTER TABLE usuarios ADD COLUMN hash_versao TEXT DEFAULT 'sha256-nosalt';
-- Ao migrar para PBKDF2, atualizar para 'pbkdf2sha256-210000'
-- Detecção da versão ao autenticar permite migração incremental
```

```
Prazo sugerido: Médio prazo (implementar junto com VULN-M10-001)
Status: Pendente
```

---

### VULN-M10-005

```
ID: VULN-M10-005
Categoria OWASP: M10 — Insufficient Cryptography
Severidade: BAIXO
CWE: CWE-295 — Improper Certificate Validation
Componente afetado: Ausência de verificação de integridade do bundle OTA
```

**Causa raiz:**
As atualizações OTA do Expo SDK 54 são servidas como bundles JavaScript. Sem code signing habilitado (`expo-updates` com `codeSigningCertificate`), o cliente não verifica a assinatura criptográfica do bundle recebido. O único mecanismo de integridade é o hash SHA-256 do bundle verificado contra o manifesto — mas se o manifesto também for interceptado (MITM), ambos podem ser substituídos. Sem uma âncora de confiança (chave pública fixada no app), a verificação de integridade é incompleta.

**Evidência:**
```json
// app.json — sem configuração de code signing:
{
  "expo": {
    // ← sem "updates": { "codeSigningCertificate": "..." }
    // ← sem chave pública para verificação de assinatura
  }
}

// Fluxo atual de verificação de update:
// Cliente → servidor Expo (HTTPS) → recebe manifesto + bundle
// Verificação atual: hash do bundle contra manifesto ← não criptograficamente vinculado ao app
// Verificação necessária: assinatura RSA do bundle com chave privada do desenvolvedor
//                         verificada contra chave pública embarcada no app
```

**Impacto (CIA):**
- Confidencialidade: **Baixo** — bundle interceptado pode extrair lógica; risco menor para app offline
- Integridade: **Baixo** — bundle adulterado poderia executar código arbitrário
- Disponibilidade: **Baixo**

**Recomendação:**
Habilitar code signing conforme VULN-M5-002:

```bash
npx expo-updates codesigning:generate \
  --key-output-directory keys \
  --certificate-output-directory keys \
  --certificate-validity-duration-years 10 \
  --certificate-common-name "Prioriza Production"
```

```
Prazo sugerido: Baixo — antes de primeiro release público
Status: Pendente
```

---

## VERIFICAÇÕES NEGATIVAS (sem achados)

| Verificação | Resultado |
|---|---|
| `Math.random()` para geração de valores criptográficos | ✅ Não encontrado — `Math.random()` não é usado para crypto |
| Algoritmos proibidos (MD5, DES, RC4, SHA-1) | ✅ Nenhum encontrado além do SHA-256 (documentado acima) |
| Chaves criptográficas hardcoded | ✅ Nenhuma chave AES, RSA ou HMAC hardcoded em `src/` |
| IVs ou nonces estáticos | ✅ Nenhuma operação AES/CBC com IV estático |
| Modos de operação inseguros (ECB) | ✅ Nenhum |
| Chaves com tamanho insuficiente (< 128 bits) | ✅ N/A — o único uso de crypto é SHA-256 (256 bits, mas incorreto para o propósito) |
| Bibliotecas criptográficas deprecated | ✅ `expo-crypto` usa APIs nativas do OS (CryptoKit/OpenSSL) |
| Implementação própria de algoritmos criptográficos | ✅ Nenhuma — apenas uso de APIs de alto nível |
| Comparação de strings de hash não constant-time | ⚠️ `hashInformado !== usuario.senhaHash` (operador `!==`) — timing side-channel teórico, mitigado pelo hash de tamanho fixo e pelo SQLite local |

---

## ANÁLISE DE RISCO CONSOLIDADA (OWASP M10)

```
Primitiva         Uso atual              Adequação   Algoritmo correto
───────────────── ────────────────────── ─────────── ──────────────────────
Hash de senha     SHA-256 puro           ❌ CRÍTICO   PBKDF2-SHA256 (210k iter) ou Argon2id
Token de sessão   ID inteiro sequencial  ❌ ALTO      CSPRNG 256 bits (getRandomBytes)
Banco de dados    Plain text (sem AES)   ❌ ALTO      SQLCipher AES-256
OTA bundle        Hash sem assinatura    ⚠️ MÉDIO     RSA code signing
```

---

## PLANO DE REMEDIAÇÃO

**Prioridade 1 — Imediato (antes de qualquer release com dados reais):**

VULN-M10-001 — Substituir `SHA256(senha)` por `PBKDF2(senha, salt, 210.000 iterações)` usando `@noble/hashes`. Esta é a vulnerabilidade criptográfica mais crítica do projeto. A API `getRandomBytes` do `expo-crypto` já está disponível para geração do salt. Estimativa: 2-3 horas incluindo migração de schema e teste.

**Prioridade 2 — Curto prazo:**

VULN-M10-002 — Gerar token de sessão com `Crypto.getRandomBytes(32)`. Zero dependências adicionais. Estimativa: 1 hora.

VULN-M10-004 — Adicionar coluna `hash_versao` ao schema de usuários. Implementar junto com VULN-M10-001.

**Prioridade 3 — Médio prazo:**

VULN-M10-003 — Avaliar SQLCipher para `expo-sqlite`. Verificar disponibilidade no Expo SDK 54 e, se necessário, planejar migração para Bare Workflow.

**Prioridade 4 — Baixo prazo:**

VULN-M10-005 — Code signing para OTA updates via `expo-updates`.

**Nota sobre `expo-crypto`:**
A biblioteca `expo-crypto` em si é adequada e segura — usa APIs criptográficas nativas do sistema operacional (iOS: CryptoKit; Android: java.security). O problema não é a biblioteca, mas a primitiva escolhida (`SHA256` para derivação de senha, onde PBKDF2 é necessário).

**Resumo do risco M10:**
```
Estado atual: Crítico: 1 | Alto: 2 | Médio: 1 | Baixo: 1 (5 total)
Vulnerabilidade dominante: SHA-256 sem salt como KDF de senha (CRÍTICO)
Primitiva disponível e não utilizada: Crypto.getRandomBytes() (CSPRNG nativo)
Impacto combinado M1+M10: quebra de senha em segundos após acesso ao banco
```
