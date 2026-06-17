import { View, Text, StyleSheet } from 'react-native'
import type { PrioridadeTipo } from '@/tipos/Tarefa'
import { cores } from '@/constantes/cores'
import { tipografia } from '@/constantes/tipografia'
import { espacamentos } from '@/constantes/espacamentos'

interface BadgePrioridadeProps {
  prioridade: PrioridadeTipo
}

const configPrioridade: Record<PrioridadeTipo, { rotulo: string; cor: string; fundo: string }> = {
  alta: { rotulo: 'Alta', cor: cores.prioridadeAlta, fundo: '#FAF0EE' },
  media: { rotulo: 'Média', cor: cores.prioridadeMedia, fundo: '#FBF6E8' },
  baixa: { rotulo: 'Baixa', cor: cores.prioridadeBaixa, fundo: '#EFF5EC' },
}

export function BadgePrioridade({ prioridade }: BadgePrioridadeProps) {
  const config = configPrioridade[prioridade]

  return (
    <View style={[estilos.badge, { backgroundColor: config.fundo, borderColor: config.cor }]}>
      <Text style={[estilos.texto, { color: config.cor }]}>{config.rotulo}</Text>
    </View>
  )
}

const estilos = StyleSheet.create({
  badge: {
    paddingHorizontal: espacamentos.sm,
    paddingVertical: 2,
    borderRadius: espacamentos.bordaRaioPilula,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  texto: {
    fontSize: tipografia.tamanhoCaption,
    fontFamily: tipografia.familiaMedio,
  },
})
