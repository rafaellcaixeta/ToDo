import { Redirect, Stack } from 'expo-router'
import { ActivityIndicator, View } from 'react-native'
import { TarefasProvider } from '@/contextos/TarefasContexto'
import { usarAutenticacao } from '@/hooks/usarAutenticacao'
import { cores } from '@/constantes/cores'
import { tipografia } from '@/constantes/tipografia'

export default function AppLayout() {
  const { usuarioAtual, carregando } = usarAutenticacao()

  if (carregando) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: cores.cremePrincipal }}>
        <ActivityIndicator size="large" color={cores.verdeMusgoPrincipal} />
      </View>
    )
  }

  if (!usuarioAtual) {
    return <Redirect href="/(auth)/login" />
  }

  return (
    <TarefasProvider>
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: cores.cremePrincipal },
          headerTintColor: cores.textoPrimario,
          headerTitleStyle: {
            fontFamily: tipografia.familiaNegrito,
            fontSize: tipografia.tamanhoBotao,
            color: cores.textoPrimario,
          },
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="tarefas/[id]" options={{ title: 'Nova tarefa', headerBackTitle: 'Voltar' }} />
      </Stack>
    </TarefasProvider>
  )
}
