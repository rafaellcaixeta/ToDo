import { View, Text, StyleSheet } from 'react-native'
import { cores } from '@/constantes/cores'
import { tipografia } from '@/constantes/tipografia'
import { espacamentos } from '@/constantes/espacamentos'

interface TelaVaziaProps {
  titulo: string
  descricao?: string
}

export function TelaVazia({ titulo, descricao }: TelaVaziaProps) {
  return (
    <View style={estilos.container}>
      <Text style={estilos.icone}>📋</Text>
      <Text style={estilos.titulo}>{titulo}</Text>
      {descricao ? <Text style={estilos.descricao}>{descricao}</Text> : null}
    </View>
  )
}

const estilos = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: espacamentos.xl,
    paddingVertical: espacamentos.xxl,
  },
  icone: {
    fontSize: 48,
    marginBottom: espacamentos.base,
  },
  titulo: {
    fontSize: tipografia.tamanhoSubtitulo,
    fontFamily: tipografia.familiaNegrito,
    color: cores.textoPrimario,
    textAlign: 'center',
    marginBottom: espacamentos.sm,
  },
  descricao: {
    fontSize: tipografia.tamanhoCorpo,
    fontFamily: tipografia.familiaBase,
    color: cores.textoSecundario,
    textAlign: 'center',
  },
})
