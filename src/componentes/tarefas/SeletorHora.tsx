import { useState } from 'react'
import { View, Text, TouchableOpacity, Platform, StyleSheet } from 'react-native'
import DateTimePicker, { type DateTimePickerEvent } from '@react-native-community/datetimepicker'
import { cores } from '@/constantes/cores'
import { tipografia } from '@/constantes/tipografia'
import { espacamentos } from '@/constantes/espacamentos'

interface SeletorHoraProps {
  valor: string | null
  aoSelecionar: (hora: string | null) => void
  rotulo?: string
  erro?: string
}

function horaParaDate(hora: string | null): Date {
  const agora = new Date()
  if (!hora) return agora
  const [h, m] = hora.split(':').map(Number)
  agora.setHours(h, m, 0, 0)
  return agora
}

function dateParaHora(date: Date): string {
  return `${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`
}

export function SeletorHora({ valor, aoSelecionar, rotulo = 'Hora', erro }: SeletorHoraProps) {
  const [mostrando, definirMostrando] = useState(false)

  function aoMudar(_evento: DateTimePickerEvent, dataSelecionada?: Date) {
    if (Platform.OS === 'android') {
      definirMostrando(false)
    }
    if (dataSelecionada) {
      aoSelecionar(dateParaHora(dataSelecionada))
    }
  }

  function limpar() {
    aoSelecionar(null)
  }

  return (
    <View style={estilos.container}>
      <Text style={estilos.rotulo}>{rotulo}</Text>
      <View style={estilos.linha}>
        <TouchableOpacity
          style={[estilos.campo, erro ? estilos.campoErro : null]}
          onPress={() => definirMostrando(true)}
          activeOpacity={0.7}
        >
          <Text style={[estilos.textoHora, !valor && estilos.placeholder]}>
            {valor ?? 'Selecionar hora'}
          </Text>
        </TouchableOpacity>
        {valor ? (
          <TouchableOpacity style={estilos.botaoLimpar} onPress={limpar}>
            <Text style={estilos.textoBotaoLimpar}>✕</Text>
          </TouchableOpacity>
        ) : null}
      </View>
      {erro ? <Text style={estilos.erro}>{erro}</Text> : null}

      {mostrando && (
        <DateTimePicker
          value={horaParaDate(valor)}
          mode="time"
          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
          onChange={aoMudar}
          is24Hour
          locale="pt-BR"
        />
      )}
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
  linha: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacamentos.sm,
  },
  campo: {
    flex: 1,
    height: espacamentos.alturaInput,
    paddingHorizontal: espacamentos.base,
    borderRadius: espacamentos.bordaRaio,
    borderWidth: 1.5,
    borderColor: cores.cremeBorda,
    backgroundColor: cores.cremePrincipal,
    justifyContent: 'center',
  },
  campoErro: {
    borderColor: cores.erro,
    backgroundColor: cores.erroFundo,
  },
  textoHora: {
    fontSize: tipografia.tamanhoCorpo,
    fontFamily: tipografia.familiaBase,
    color: cores.textoPrimario,
  },
  placeholder: {
    color: cores.textoDesabilitado,
  },
  botaoLimpar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: cores.cremeEscuro,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textoBotaoLimpar: {
    fontSize: tipografia.tamanhoCaption,
    color: cores.textoSecundario,
  },
  erro: {
    fontSize: tipografia.tamanhoCaption,
    fontFamily: tipografia.familiaBase,
    color: cores.erro,
    marginTop: espacamentos.xs,
  },
})
