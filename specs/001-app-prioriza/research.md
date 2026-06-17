# Research: Prioriza — Decisões Técnicas

**Feature**: 001-app-prioriza
**Data**: 2026-06-09
**Status**: Completo — sem NEEDS CLARIFICATION pendentes

---

## Decisão 1: API do expo-sqlite (CRÍTICA)

**Decisão**: Usar `expo-sqlite` v14+ com API totalmente assíncrona (`openDatabaseAsync`, `withTransactionAsync`, `runAsync`, `getFirstAsync`, `getAllAsync`).

**Contexto**: O Expo SDK 52+ inclui expo-sqlite v14, que abandonou completamente a API síncrona (`openDatabase`, `transaction`). A API antiga ainda aparece em tutoriais mas está deprecated e não funciona no SDK atual. Usar a API errada resulta em erro silencioso ou crash em tempo de execução.

**Padrão correto:**
```typescript
// CORRETO — async
const banco = await SQLite.openDatabaseAsync('prioriza.db')
await banco.runAsync('INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)', [name, email, hash])
const usuario = await banco.getFirstAsync<Usuario>('SELECT * FROM users WHERE email = ?', [email])

// ERRADO — sync (deprecated, não usar)
const banco = SQLite.openDatabase('prioriza.db')  // ❌
banco.transaction(tx => { ... })  // ❌
```

**Alternativas consideradas**: expo-sqlite v13 (sync API) — rejeitada por incompatibilidade com Expo SDK 52+.

---

## Decisão 2: Hash de Senha com expo-crypto

**Decisão**: Usar `Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, senha)` para gerar hash antes de persistir.

**Contexto**: `expo-crypto` v14+ expõe a função como async. Retorna uma string hexadecimal. SHA-256 é aceito para armazenamento local em projeto de apresentação (bcrypt seria ideal para produção real mas adiciona dependência nativa incompatível com Expo Managed).

**Padrão correto:**
```typescript
import * as Crypto from 'expo-crypto'

async function gerarHash(senha: string): Promise<string> {
  return await Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    senha
  )
}
```

**Alternativas consideradas**: bcrypt — rejeitado por incompatibilidade com Expo Managed Workflow. MD5/SHA1 — proibidos pela constituição.

---

## Decisão 3: Persistência de Sessão

**Decisão**: Usar `expo-secure-store` para armazenar o `user_id` da sessão ativa entre encerramentos do app.

**Contexto**: A constituição proíbe AsyncStorage para dados relacionais, mas persistir apenas um `user_id` (integer) é um caso de auth token, não de dado relacional. `expo-secure-store` usa o Keychain (iOS) e Keystore (Android) — mais apropriado para credenciais de sessão do que AsyncStorage puro.

**Padrão correto:**
```typescript
import * as SecureStore from 'expo-secure-store'

await SecureStore.setItemAsync('usuario_id', String(userId))
const usuarioId = await SecureStore.getItemAsync('usuario_id')
```

**Alternativas consideradas**: AsyncStorage — funcional mas sem criptografia em repouso; rejeitado em favor de expo-secure-store que oferece mais segurança com zero custo adicional em Expo Managed.

---

## Decisão 4: Seletor de Data

**Decisão**: Usar `@react-native-community/datetimepicker` via `expo` (já incluso no Expo SDK) em modo modal com comportamento diferente por plataforma.

**Contexto**: Não existe seletor de data nativo no React Native core. No Expo Managed Workflow, `@react-native-community/datetimepicker` está disponível sem ejeção. Comportamento: iOS → spinner integrado; Android → dialog nativo. Para unificar a experiência, envolver em um modal customizado.

**Padrão correto:**
```typescript
import DateTimePicker from '@react-native-community/datetimepicker'

// Exibir condicionalmente dentro de um Modal
{mostrarSeletor && (
  <DateTimePicker
    value={dataAtual}
    mode="date"
    display={Platform.OS === 'ios' ? 'spinner' : 'default'}
    onChange={(evento, data) => {
      definirMostrarSeletor(false)
      if (data) definirDataAtual(data)
    }}
  />
)}
```

**Alternativas consideradas**: Input de texto manual (má UX) — rejeitado. `react-native-modal-datetime-picker` — dependência extra desnecessária.

---

## Decisão 5: Inicialização do Banco (Guard de Loading)

**Decisão**: Inicializar o banco no `_layout.tsx` raiz com estado `carregando`, e bloquear a renderização de qualquer tela até que o banco esteja pronto.

**Contexto**: `openDatabaseAsync` é async. Se qualquer tela tentar fazer uma query antes da conexão estar estabelecida, a app crasha. A inicialização deve acontecer uma única vez, no nível mais alto da árvore de componentes, usando um estado `inicializado` como guard.

**Padrão correto:**
```typescript
// app/_layout.tsx
const [inicializado, definirInicializado] = useState(false)

useEffect(() => {
  async function iniciar() {
    await inicializarBanco()
    definirInicializado(true)
  }
  iniciar()
}, [])

if (!inicializado) return <TelaCarregando />
```

---

## Decisão 6: Carregamento de Fontes (Inter)

**Decisão**: Usar `useFonts` do `@expo-google-fonts/inter` combinado com `SplashScreen.preventAutoHideAsync()` para evitar FOUC (Flash of Unstyled Content).

**Contexto**: As fontes são carregadas assincronamente. Se a UI renderizar antes das fontes estarem prontas, o texto aparece com a fonte padrão por um frame antes de mudar (FOUC). A solução padrão do Expo é manter a splash screen visível até as fontes carregarem.

**Padrão correto:**
```typescript
SplashScreen.preventAutoHideAsync()

const [fontesCarregadas] = useFonts({ 'Inter-Regular': Inter_400Regular, ... })

useEffect(() => {
  if (fontesCarregadas) SplashScreen.hideAsync()
}, [fontesCarregadas])
```

---

## Decisão 7: Path Alias `@/`

**Decisão**: Configurar o alias `@/` no `tsconfig.json` e no `babel.config.js` para apontar para `./src/`.

**Contexto**: Expo Router suporta `@/` nativamente via Babel, mas precisa de configuração explícita no `tsconfig.json` para o TypeScript resolver corretamente. Sem isso, todos os imports `@/constantes/cores` falharão em tempo de compilação.

**Configuração necessária:**
```json
// tsconfig.json
{
  "compilerOptions": {
    "baseUrl": ".",
    "paths": { "@/*": ["src/*"] }
  }
}
```

---

## Decisão 8: Formulários com react-hook-form + KeyboardAvoidingView

**Decisão**: Envolver todos os formulários em `KeyboardAvoidingView` + `ScrollView` para evitar que o teclado virtual cubra campos inferiores, especialmente em iOS.

**Contexto**: Em iOS, o teclado virtual sobe por sobre a tela sem deslocar o conteúdo por padrão. Campos na metade inferior do formulário ficam ocultos. `KeyboardAvoidingView` com `behavior="padding"` no iOS corrige isso.

**Padrão correto:**
```typescript
<KeyboardAvoidingView
  behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
  style={{ flex: 1 }}
>
  <ScrollView>
    {/* campos do formulário */}
  </ScrollView>
</KeyboardAvoidingView>
```

---

## Resumo de Dependências a Instalar

| Pacote | Versão | Comando |
|---|---|---|
| expo (SDK 52) | latest | `npx create-expo-app` |
| expo-router | ^4 | incluído no template |
| expo-sqlite | ^15 | `npx expo install expo-sqlite` |
| expo-crypto | ^13 | `npx expo install expo-crypto` |
| expo-secure-store | ^13 | `npx expo install expo-secure-store` |
| expo-font | ^12 | `npx expo install expo-font` |
| @expo-google-fonts/inter | ^0.2 | `npx expo install @expo-google-fonts/inter` |
| expo-splash-screen | ^0.27 | `npx expo install expo-splash-screen` |
| @react-native-community/datetimepicker | ^8 | `npx expo install @react-native-community/datetimepicker` |
| react-hook-form | ^7 | `npm install react-hook-form` |
| dayjs | ^1 | `npm install dayjs` |
