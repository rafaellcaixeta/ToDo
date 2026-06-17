import { Modal, View, Text, TouchableOpacity, StyleSheet } from 'react-native'
import { cores } from '@/constantes/cores'
import { tipografia } from '@/constantes/tipografia'
import { espacamentos } from '@/constantes/espacamentos'

interface DialogConfirmacaoProps {
  visivel: boolean
  titulo: string
  mensagem: string
  rotuloConfirmar?: string
  rotuloNegar?: string
  aoConfirmar: () => void
  aoCancelar: () => void
  destrutivo?: boolean
}

export function DialogConfirmacao({
  visivel,
  titulo,
  mensagem,
  rotuloConfirmar = 'Confirmar',
  rotuloNegar = 'Cancelar',
  aoConfirmar,
  aoCancelar,
  destrutivo = false,
}: DialogConfirmacaoProps) {
  return (
    <Modal
      visible={visivel}
      transparent
      animationType="fade"
      onRequestClose={aoCancelar}
    >
      <TouchableOpacity style={estilos.sobreposicao} activeOpacity={1} onPress={aoCancelar}>
        <TouchableOpacity activeOpacity={1} style={estilos.caixa}>
          <Text style={estilos.titulo}>{titulo}</Text>
          <Text style={estilos.mensagem}>{mensagem}</Text>
          <View style={estilos.botoes}>
            <TouchableOpacity style={estilos.botaoCancelar} onPress={aoCancelar}>
              <Text style={estilos.textoCancelar}>{rotuloNegar}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[estilos.botaoConfirmar, destrutivo && estilos.botaoDestrutivo]}
              onPress={aoConfirmar}
            >
              <Text style={estilos.textoConfirmar}>{rotuloConfirmar}</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </TouchableOpacity>
    </Modal>
  )
}

const estilos = StyleSheet.create({
  sobreposicao: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: espacamentos.base,
  },
  caixa: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: cores.cremePrincipal,
    borderRadius: espacamentos.bordaRaioGrande,
    padding: espacamentos.lg,
  },
  titulo: {
    fontSize: tipografia.tamanhoSubtitulo,
    fontFamily: tipografia.familiaNegrito,
    color: cores.textoPrimario,
    marginBottom: espacamentos.sm,
  },
  mensagem: {
    fontSize: tipografia.tamanhoCorpo,
    fontFamily: tipografia.familiaBase,
    color: cores.textoSecundario,
    marginBottom: espacamentos.lg,
    lineHeight: 20,
  },
  botoes: {
    flexDirection: 'row',
    gap: espacamentos.sm,
  },
  botaoCancelar: {
    flex: 1,
    paddingVertical: espacamentos.md,
    borderRadius: espacamentos.bordaRaio,
    borderWidth: 1.5,
    borderColor: cores.cremeBorda,
    alignItems: 'center',
  },
  textoCancelar: {
    fontSize: tipografia.tamanhoBotao,
    fontFamily: tipografia.familiaMedio,
    color: cores.textoSecundario,
  },
  botaoConfirmar: {
    flex: 1,
    paddingVertical: espacamentos.md,
    borderRadius: espacamentos.bordaRaio,
    backgroundColor: cores.verdeMusgoPrincipal,
    alignItems: 'center',
  },
  botaoDestrutivo: {
    backgroundColor: cores.erro,
  },
  textoConfirmar: {
    fontSize: tipografia.tamanhoBotao,
    fontFamily: tipografia.familiaMedio,
    color: cores.branco,
  },
})
