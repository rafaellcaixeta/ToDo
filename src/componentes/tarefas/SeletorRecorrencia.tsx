import { View, Text, TouchableOpacity, StyleSheet } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import type { RecorrenciaTipo } from '@/tipos/Tarefa'
import { cores } from '@/constantes/cores'
import { tipografia } from '@/constantes/tipografia'
import { espacamentos } from '@/constantes/espacamentos'

interface OpcaoRecorrencia {
  valor: RecorrenciaTipo | null
  rotulo: string
  icone: keyof typeof Ionicons.glyphMap
}

const opcoes: OpcaoRecorrencia[] = [
  { valor: null,        rotulo: 'Nenhuma',    icone: 'close-circle-outline' },
  { valor: 'diaria',   rotulo: 'Diária',     icone: 'sunny-outline' },
  { valor: 'dias_uteis', rotulo: 'Seg–Sex',  icone: 'briefcase-outline' },
  { valor: 'semanal',  rotulo: 'Semanal',    icone: 'calendar-outline' },
  { valor: 'mensal',   rotulo: 'Mensal',     icone: 'repeat-outline' },
]

interface SeletorRecorrenciaProps {
  valor: RecorrenciaTipo | null
  aoSelecionar: (recorrencia: RecorrenciaTipo | null) => void
}

export function SeletorRecorrencia({ valor, aoSelecionar }: SeletorRecorrenciaProps) {
  return (
    <View style={estilos.container}>
      <Text style={estilos.rotulo}>Repetição</Text>
      <View style={estilos.grade}>
        {opcoes.map((opcao) => {
          const ativo = valor === opcao.valor
          return (
            <TouchableOpacity
              key={String(opcao.valor)}
              style={[estilos.opcao, ativo && estilos.opcaoAtiva]}
              onPress={() => aoSelecionar(opcao.valor)}
              activeOpacity={0.7}
            >
              <Ionicons
                name={opcao.icone}
                size={18}
                color={ativo ? cores.branco : cores.textoSecundario}
              />
              <Text style={[estilos.opcaoTexto, ativo && estilos.opcaoTextoAtivo]}>
                {opcao.rotulo}
              </Text>
            </TouchableOpacity>
          )
        })}
      </View>
    </View>
  )
}

const estilos = StyleSheet.create({
  container: {
    marginBottom: espacamentos.base,
  },
  rotulo: {
    fontSize: tipografia.tamanhoCaption,
    fontFamily: tipografia.familiaMedio,
    color: cores.textoSecundario,
    marginBottom: espacamentos.sm,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  grade: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: espacamentos.sm,
  },
  opcao: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacamentos.xs,
    paddingVertical: espacamentos.sm,
    paddingHorizontal: espacamentos.md,
    borderRadius: espacamentos.bordaRaio,
    borderWidth: 1.5,
    borderColor: cores.cremeBorda,
    backgroundColor: cores.cremePrincipal,
  },
  opcaoAtiva: {
    backgroundColor: cores.verdeMusgoPrincipal,
    borderColor: cores.verdeMusgoPrincipal,
  },
  opcaoTexto: {
    fontSize: tipografia.tamanhoCaption,
    fontFamily: tipografia.familiaMedio,
    color: cores.textoSecundario,
  },
  opcaoTextoAtivo: {
    color: cores.branco,
  },
})
