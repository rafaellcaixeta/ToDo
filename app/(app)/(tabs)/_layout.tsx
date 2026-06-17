import { Stack, Tabs, useRouter } from 'expo-router'
import { TouchableOpacity, Text, StyleSheet } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { usarAutenticacao } from '@/hooks/usarAutenticacao'
import { cores } from '@/constantes/cores'
import { tipografia } from '@/constantes/tipografia'
import { espacamentos } from '@/constantes/espacamentos'

export default function TabsLayout() {
  const { sair } = usarAutenticacao()
  const router = useRouter()

  async function aoSair() {
    await sair()
    router.replace('/(auth)/login')
  }

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <Tabs
        screenOptions={{
          headerStyle: { backgroundColor: cores.cremePrincipal },
          headerTintColor: cores.textoPrimario,
          headerTitleStyle: {
            fontFamily: tipografia.familiaNegrito,
            fontSize: tipografia.tamanhoBotao,
            color: cores.textoPrimario,
          },
          headerRight: () => (
            <TouchableOpacity onPress={aoSair} style={estilos.botaoSair}>
              <Text style={estilos.textoBotaoSair}>Sair</Text>
            </TouchableOpacity>
          ),
          tabBarStyle: {
            backgroundColor: cores.cremePrincipal,
            borderTopColor: cores.cremeBorda,
            borderTopWidth: 1,
          },
          tabBarActiveTintColor: cores.verdeMusgoPrincipal,
          tabBarInactiveTintColor: cores.textoSecundario,
          tabBarLabelStyle: {
            fontFamily: tipografia.familiaMedio,
            fontSize: 11,
          },
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            title: 'Prioriza',
            tabBarLabel: 'Tarefas',
            tabBarIcon: ({ color, size }) => (
              <Ionicons name="list-outline" size={size} color={color} />
            ),
          }}
        />
        <Tabs.Screen
          name="historico"
          options={{
            title: 'Histórico',
            tabBarLabel: 'Histórico',
            tabBarIcon: ({ color, size }) => (
              <Ionicons name="checkmark-done-outline" size={size} color={color} />
            ),
          }}
        />
      </Tabs>
    </>
  )
}

const estilos = StyleSheet.create({
  botaoSair: {
    paddingHorizontal: espacamentos.sm,
  },
  textoBotaoSair: {
    fontSize: tipografia.tamanhoCorpo,
    fontFamily: tipografia.familiaMedio,
    color: cores.verdeMusgoPrincipal,
  },
})
