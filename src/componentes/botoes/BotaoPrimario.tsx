import { ActivityIndicator, StyleSheet, Text, TouchableOpacity } from 'react-native'
import { cores } from '@/constantes/cores'
import { espacamentos } from '@/constantes/espacamentos'
import { tipografia } from '@/constantes/tipografia'

type Variante = 'primario' | 'secundario' | 'destrutivo'

interface BotaoPrimarioProps {
  rotulo: string
  aoTocar: () => void
  carregando?: boolean
  desabilitado?: boolean
  variante?: Variante
}

export function BotaoPrimario({
  rotulo,
  aoTocar,
  carregando = false,
  desabilitado = false,
  variante = 'primario',
}: BotaoPrimarioProps) {
  const estaDesabilitado = desabilitado || carregando

  return (
    <TouchableOpacity
      style={[estilos.botao, estilos[variante], estaDesabilitado && estilos.desabilitado]}
      onPress={aoTocar}
      disabled={estaDesabilitado}
      activeOpacity={0.8}
    >
      {carregando ? (
        <ActivityIndicator color={variante === 'primario' ? cores.cremePrincipal : cores.verdeMusgoPrincipal} />
      ) : (
        <Text style={[estilos.rotulo, estilos[`rotulo_${variante}`]]}>{rotulo}</Text>
      )}
    </TouchableOpacity>
  )
}

const estilos = StyleSheet.create({
  botao: {
    height: espacamentos.alturaBotao,
    borderRadius: espacamentos.bordaRaio,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: espacamentos.base,
  },
  primario: {
    backgroundColor: cores.verdeMusgoPrincipal,
  },
  secundario: {
    backgroundColor: cores.transparente,
    borderWidth: espacamentos.bordaLargura,
    borderColor: cores.verdeMusgoPrincipal,
  },
  destrutivo: {
    backgroundColor: cores.erro,
  },
  desabilitado: {
    opacity: 0.5,
  },
  rotulo: {
    fontSize: tipografia.tamanhoBotao,
    fontFamily: tipografia.familiaMedio,
  },
  rotulo_primario: {
    color: cores.cremePrincipal,
  },
  rotulo_secundario: {
    color: cores.verdeMusgoPrincipal,
  },
  rotulo_destrutivo: {
    color: cores.branco,
  },
})
