import { useState } from 'react'
import { StyleSheet, Text, TextInput, TouchableOpacity, View, type TextInputProps } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { cores } from '@/constantes/cores'
import { espacamentos } from '@/constantes/espacamentos'
import { tipografia } from '@/constantes/tipografia'

interface CampoTextoProps extends TextInputProps {
  rotulo: string
  erro?: string
}

export function CampoTexto({ rotulo, erro, style, secureTextEntry, ...props }: CampoTextoProps) {
  const temErro = !!erro
  const [senhaVisivel, definirSenhaVisivel] = useState(false)
  const ehCampoSenha = !!secureTextEntry

  return (
    <View style={estilos.container}>
      <Text style={estilos.rotulo}>{rotulo}</Text>
      <View style={estilos.inputWrapper}>
        <TextInput
          style={[
            estilos.input,
            temErro && estilos.inputErro,
            ehCampoSenha && estilos.inputComIcone,
            style,
          ]}
          placeholderTextColor={cores.textoDesabilitado}
          autoCapitalize="none"
          secureTextEntry={ehCampoSenha && !senhaVisivel}
          {...props}
        />
        {ehCampoSenha && (
          <TouchableOpacity
            style={estilos.olhoBtn}
            onPress={() => definirSenhaVisivel(v => !v)}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Ionicons
              name={senhaVisivel ? 'eye-outline' : 'eye-off-outline'}
              size={20}
              color={cores.textoSecundario}
            />
          </TouchableOpacity>
        )}
      </View>
      {temErro && <Text style={estilos.mensagemErro}>{erro}</Text>}
    </View>
  )
}

const estilos = StyleSheet.create({
  container: {
    marginBottom: espacamentos.md,
  },
  rotulo: {
    fontSize: tipografia.tamanhoCaption,
    fontFamily: tipografia.familiaMedio,
    color: cores.textoSecundario,
    marginBottom: espacamentos.xs,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  inputWrapper: {
    position: 'relative',
    justifyContent: 'center',
  },
  input: {
    height: espacamentos.alturaInput,
    borderWidth: espacamentos.bordaLargura,
    borderColor: cores.cremeBorda,
    borderRadius: espacamentos.bordaRaio,
    paddingHorizontal: espacamentos.base,
    fontSize: tipografia.tamanhoCorpo,
    fontFamily: tipografia.familiaBase,
    color: cores.textoPrimario,
    backgroundColor: cores.branco,
  },
  inputComIcone: {
    paddingRight: 44,
  },
  inputErro: {
    borderColor: cores.erro,
    backgroundColor: cores.erroFundo,
  },
  olhoBtn: {
    position: 'absolute',
    right: espacamentos.base,
    height: '100%',
    justifyContent: 'center',
  },
  mensagemErro: {
    fontSize: tipografia.tamanhoCaption,
    fontFamily: tipografia.familiaBase,
    color: cores.erro,
    marginTop: espacamentos.xs,
  },
})
