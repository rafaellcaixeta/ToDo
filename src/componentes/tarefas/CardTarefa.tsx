import { View, Text, TouchableOpacity, StyleSheet } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import type { Tarefa, PrioridadeTipo } from '@/tipos/Tarefa'
import { formatarDataRelativa } from '@/utils/formatadores'
import { cores } from '@/constantes/cores'
import { tipografia } from '@/constantes/tipografia'
import { espacamentos } from '@/constantes/espacamentos'

const corPrioridade: Record<PrioridadeTipo, string> = {
  alta: cores.prioridadeAlta,
  media: cores.prioridadeMedia,
  baixa: cores.prioridadeBaixa,
}

const iconePrioridade: Record<PrioridadeTipo, keyof typeof Ionicons.glyphMap> = {
  alta: 'flame-outline',
  media: 'time-outline',
  baixa: 'leaf-outline',
}

const rotuloPrioridade: Record<PrioridadeTipo, string> = {
  alta: 'Alta',
  media: 'Média',
  baixa: 'Baixa',
}

interface CardTarefaProps {
  tarefa: Tarefa
  aoTocar: () => void
  aoAlternarStatus: () => void
}

export function CardTarefa({ tarefa, aoTocar, aoAlternarStatus }: CardTarefaProps) {
  const concluida = tarefa.status === 'concluida'
  const cor = concluida ? cores.textoDesabilitado : corPrioridade[tarefa.prioridade]

  return (
    <View style={estilos.row}>
      {/* Coluna da timeline: linha + círculo com ícone */}
      <View style={estilos.timelineCol}>
        <View style={estilos.linhaVertical} />
        <View style={[estilos.circulo, { backgroundColor: cor }]}>
          {concluida ? (
            <Ionicons name="checkmark" size={14} color={cores.branco} />
          ) : (
            <Ionicons name={iconePrioridade[tarefa.prioridade]} size={14} color={cores.branco} />
          )}
        </View>
      </View>

      {/* Card com conteúdo */}
      <TouchableOpacity
        style={estilos.card}
        onPress={aoTocar}
        activeOpacity={0.75}
      >
        <View style={estilos.conteudo}>
          <Text
            style={[estilos.titulo, concluida && estilos.tituloConcluido]}
            numberOfLines={2}
          >
            {tarefa.titulo}
          </Text>

          <View style={estilos.metaDados}>
            <View style={[estilos.badgePrioridade, { backgroundColor: cor + '22' }]}>
              <Text style={[estilos.textoPrioridade, { color: cor }]}>
                {rotuloPrioridade[tarefa.prioridade]}
              </Text>
            </View>

            {tarefa.recorrencia ? (
              <View style={estilos.badgeRecorrencia}>
                <Ionicons name="repeat-outline" size={11} color={cores.verdeMusgoPrincipal} />
              </View>
            ) : null}

            {(tarefa.hora || tarefa.dataVencimento) ? (
              <Text
                style={[
                  estilos.data,
                  tarefa.dataVencimento && dataVencida(tarefa.dataVencimento) && !concluida && estilos.dataVencida,
                ]}
              >
                {[
                  tarefa.hora,
                  tarefa.dataVencimento ? formatarDataRelativa(tarefa.dataVencimento) : null,
                ].filter(Boolean).join(' · ')}
              </Text>
            ) : null}
          </View>
        </View>

        {/* Toggle de status */}
        <TouchableOpacity
          style={[estilos.toggle, concluida && { backgroundColor: cores.verdeMusgoPrincipal, borderColor: cores.verdeMusgoPrincipal }]}
          onPress={aoAlternarStatus}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          accessibilityLabel={concluida ? 'Desfazer conclusão' : 'Marcar como concluída'}
        >
          {concluida && <Ionicons name="checkmark" size={14} color={cores.branco} />}
        </TouchableOpacity>
      </TouchableOpacity>
    </View>
  )
}

function dataVencida(dataIso: string): boolean {
  const hoje = new Date()
  hoje.setHours(0, 0, 0, 0)
  const vencimento = new Date(dataIso + 'T00:00:00')
  return vencimento < hoje
}

const estilos = StyleSheet.create({
  row: {
    flexDirection: 'row',
    paddingHorizontal: espacamentos.base,
    marginBottom: espacamentos.sm,
  },
  timelineCol: {
    width: 36,
    alignItems: 'center',
    paddingTop: 14,
  },
  linhaVertical: {
    position: 'absolute',
    top: 0,
    bottom: -espacamentos.sm,
    width: 2,
    backgroundColor: cores.cremeBorda,
    borderRadius: 1,
  },
  circulo: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1,
  },
  card: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: cores.branco,
    borderRadius: espacamentos.bordaRaioGrande,
    padding: espacamentos.md,
    marginLeft: espacamentos.sm,
    borderWidth: 1,
    borderColor: cores.cremeBorda,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
    gap: espacamentos.sm,
  },
  conteudo: {
    flex: 1,
    gap: espacamentos.xs,
  },
  titulo: {
    fontSize: tipografia.tamanhoCorpo,
    fontFamily: tipografia.familiaMedio,
    color: cores.textoPrimario,
    lineHeight: 20,
  },
  tituloConcluido: {
    color: cores.textoDesabilitado,
    textDecorationLine: 'line-through',
  },
  metaDados: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacamentos.sm,
    flexWrap: 'wrap',
  },
  badgePrioridade: {
    paddingHorizontal: espacamentos.sm,
    paddingVertical: 2,
    borderRadius: espacamentos.bordaRaioPilula,
  },
  badgeRecorrencia: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: cores.verdeMusgoClaroFundo,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textoPrioridade: {
    fontSize: tipografia.tamanhoCaption,
    fontFamily: tipografia.familiaMedio,
  },
  data: {
    fontSize: tipografia.tamanhoCaption,
    fontFamily: tipografia.familiaBase,
    color: cores.textoSecundario,
  },
  dataVencida: {
    color: cores.erro,
  },
  toggle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 2,
    borderColor: cores.cremeBorda,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
})
