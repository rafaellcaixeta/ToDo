import { useEffect, useState } from 'react'
import { Stack } from 'expo-router'
import * as SplashScreen from 'expo-splash-screen'
import { useFonts, Inter_400Regular, Inter_600SemiBold, Inter_700Bold } from '@expo-google-fonts/inter'
import { inicializarBanco } from '@/banco/schema'
import { AutenticacaoProvider } from '@/contextos/AutenticacaoContexto'

SplashScreen.preventAutoHideAsync()

export default function RootLayout() {
  const [bancoInicializado, definirBancoInicializado] = useState(false)

  const [fontesCarregadas] = useFonts({
    Inter_400Regular,
    Inter_600SemiBold,
    Inter_700Bold,
  })

  useEffect(() => {
    async function inicializar() {
      try {
        await inicializarBanco()
      } finally {
        definirBancoInicializado(true)
      }
    }
    inicializar()
  }, [])

  useEffect(() => {
    if (fontesCarregadas && bancoInicializado) {
      SplashScreen.hideAsync()
    }
  }, [fontesCarregadas, bancoInicializado])

  if (!fontesCarregadas || !bancoInicializado) {
    return null
  }

  return (
    <AutenticacaoProvider>
      <Stack screenOptions={{ headerShown: false }} />
    </AutenticacaoProvider>
  )
}
