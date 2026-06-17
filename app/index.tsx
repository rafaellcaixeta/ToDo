import { Redirect } from 'expo-router'
import { View, ActivityIndicator, StyleSheet } from 'react-native'
import { usarAutenticacao } from '@/hooks/usarAutenticacao'
import { cores } from '@/constantes/cores'

export default function Inicio() {
  const { usuarioAtual, carregando } = usarAutenticacao()

  if (carregando) {
    return (
      <View style={estilos.container}>
        <ActivityIndicator size="large" color={cores.verdeMusgoPrincipal} />
      </View>
    )
  }

  if (usuarioAtual) {
    return <Redirect href="/(app)/tarefas" />
  }

  return <Redirect href="/(auth)/login" />
}

const estilos = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: cores.cremePrincipal,
    alignItems: 'center',
    justifyContent: 'center',
  },
})
