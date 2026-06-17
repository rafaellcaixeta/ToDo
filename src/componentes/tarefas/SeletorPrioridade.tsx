import { View, Text, TouchableOpacity, StyleSheet } from 'react-native'
import type { PrioridadeTipo } from '@/tipos/Tarefa'
import { cores } from '@/constantes/cores'
import { tipografia } from '@/constantes/tipografia'
import { espacamentos } from '@/constantes/espacamentos'

interface SeletorPrioridadeProps {
  valor: PrioridadeTipo
  aoSelecionar: (prioridade: PrioridadeTipo) => void
  rotulo?: string
  erro?: string
}

const opcoes: Array<{ valor: PrioridadeTipo; rotulo: string; cor: string }> = [
  { valor: 'baixa', rotulo: 'Baixa', cor: cores.prioridadeBaixa },
  { valor: 'media', rotulo: 'Média', cor: cores.prioridadeMedia },
  { valor: 'alta', rotulo: 'Alta', cor: cores.prioridadeAlta },
]

export function SeletorPrioridade({ valor, aoSelecionar, rotulo = 'Prioridade', erro }: SeletorPrioridadeProps) {
  return (
    <View style={estilos.container}>
      <Text style={estilos.rotulo}>{rotulo}</Text>
      <View style={estilos.opcoes}>
        {opcoes.map((opcao) => {
          const ativo = valor === opcao.valor
          return (
            <TouchableOpacity
              key={opcao.valor}
              style={[
                estilos.opcaoBotao,
                ativo && { backgroundColor: opcao.cor, borderColor: opcao.cor },
              ]}
              onPress={() => aoSelecionar(opcao.valor)}
              activeOpacity={0.7}
            >
              <Text
                style={[
                  estilos.opcaoTexto,
                  ativo && estilos.opcaoTextoAtivo,
                ]}
              >
                {opcao.rotulo}
              </Text>
            </TouchableOpacity>
          )
        })}
      </View>
      {erro ? <Text style={estilos.erro}>{erro}</Text> : null}
    </View>
  )
}

const estilos = StyleSheet.create({
  container: {
    marginBottom: espacamentos.base,
  },
  rotulo: {
    fontSize: tipografia.tamanhoCorpo,
    fontFamily: tipografia.familiaMedio,
    color: cores.textoPrimario,
    marginBottom: espacamentos.xs,
  },
  opcoes: {
    flexDirection: 'row',
    gap: espacamentos.sm,
  },
  opcaoBotao: {
    flex: 1,
    paddingVertical: espacamentos.sm,
    borderRadius: espacamentos.bordaRaio,
    borderWidth: 1.5,
    borderColor: cores.cremeBorda,
    alignItems: 'center',
    backgroundColor: cores.cremePrincipal,
  },
  opcaoTexto: {
    fontSize: tipografia.tamanhoCorpo,
    fontFamily: tipografia.familiaMedio,
    color: cores.textoSecundario,
  },
  opcaoTextoAtivo: {
    color: cores.branco,
  },
  erro: {
    fontSize: tipografia.tamanhoCaption,
    fontFamily: tipografia.familiaBase,
    color: cores.erro,
    marginTop: espacamentos.xs,
  },
})
