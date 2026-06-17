import { View, Text, StyleSheet, TouchableOpacity } from 'react-native'
import { formatarData } from '@/utils/formatadores'
import { cores } from '@/constantes/cores'
import { tipografia } from '@/constantes/tipografia'
import { espacamentos } from '@/constantes/espacamentos'

interface SeletorDataProps {
  valor: string | null
  aoSelecionar: (data: string | null) => void
  rotulo?: string
  erro?: string
}

export function SeletorData({ valor, aoSelecionar, rotulo = 'Data de vencimento', erro }: SeletorDataProps) {
  function aoMudar(e: React.ChangeEvent<HTMLInputElement>) {
    aoSelecionar(e.target.value || null)
  }

  return (
    <View style={estilos.container}>
      <Text style={estilos.rotulo}>{rotulo}</Text>
      <View style={estilos.linha}>
        {/* @ts-ignore — input HTML nativo via React Native Web */}
        <input
          type="date"
          value={valor ?? ''}
          onChange={aoMudar}
          style={{
            flex: 1,
            height: 48,
            paddingLeft: 12,
            paddingRight: 12,
            borderRadius: 8,
            borderWidth: 1.5,
            borderColor: erro ? cores.erro : cores.cremeBorda,
            backgroundColor: cores.cremePrincipal,
            fontSize: 15,
            fontFamily: 'Inter_400Regular',
            color: cores.textoPrimario,
            outline: 'none',
            cursor: 'pointer',
          } as React.CSSProperties}
        />
        {valor ? (
          <TouchableOpacity style={estilos.botaoLimpar} onPress={() => aoSelecionar(null)}>
            <Text style={estilos.textoBotaoLimpar}>✕</Text>
          </TouchableOpacity>
        ) : null}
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
  linha: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacamentos.sm,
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
