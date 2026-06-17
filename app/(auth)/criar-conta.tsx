import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { useRouter } from 'expo-router'
import { useForm, Controller } from 'react-hook-form'
import { CampoTexto } from '@/componentes/formularios/CampoTexto'
import { BotaoPrimario } from '@/componentes/botoes/BotaoPrimario'
import { usarAutenticacao } from '@/hooks/usarAutenticacao'
import { cores } from '@/constantes/cores'
import { espacamentos } from '@/constantes/espacamentos'
import { tipografia } from '@/constantes/tipografia'
import { validarEmail, validarNome, validarSenha, validarConfirmacaoSenha } from '@/utils/validacoes'
import { useState } from 'react'

interface FormularioCriarConta {
  nome: string
  email: string
  senha: string
  confirmarSenha: string
}

export default function TelaCriarConta() {
  const router = useRouter()
  const { criarConta } = usarAutenticacao()
  const [carregando, definirCarregando] = useState(false)
  const [erroGeral, definirErroGeral] = useState('')

  const { control, handleSubmit, getValues, formState: { errors } } = useForm<FormularioCriarConta>({
    defaultValues: { nome: '', email: '', senha: '', confirmarSenha: '' },
  })

  async function aoSubmeter(dados: FormularioCriarConta) {
    definirCarregando(true)
    definirErroGeral('')

    const resultado = await criarConta({
      nome: dados.nome,
      email: dados.email,
      senha: dados.senha,
      confirmarSenha: dados.confirmarSenha,
    })

    definirCarregando(false)

    if (!resultado.sucesso) {
      definirErroGeral(resultado.erro)
      return
    }

    router.replace('/(app)/')
  }

  return (
    <KeyboardAvoidingView
      style={estilos.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <View style={estilos.blobTopEsquerda} />
      <View style={estilos.blobTopDireita} />
      <View style={estilos.blobInferiorDireita} />

      <ScrollView
        style={estilos.scroll}
        contentContainerStyle={estilos.conteudo}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={estilos.cabecalho}>
          <Text style={estilos.titulo}>Criar sua conta</Text>
          <Text style={estilos.subtitulo}>Comece a organizar seu dia</Text>
        </View>

        {erroGeral ? <Text style={estilos.erroGeral}>{erroGeral}</Text> : null}

        <View style={estilos.formulario}>
          <Controller
            control={control}
            name="nome"
            rules={{ validate: validarNome }}
            render={({ field: { onChange, value } }) => (
              <CampoTexto
                rotulo="Nome"
                placeholder="Seu nome completo"
                value={value}
                onChangeText={onChange}
                erro={errors.nome?.message}
                autoCapitalize="words"
              />
            )}
          />

          <Controller
            control={control}
            name="email"
            rules={{ validate: validarEmail }}
            render={({ field: { onChange, value } }) => (
              <CampoTexto
                rotulo="E-mail"
                placeholder="seu@email.com"
                value={value}
                onChangeText={onChange}
                erro={errors.email?.message}
                keyboardType="email-address"
              />
            )}
          />

          <Controller
            control={control}
            name="senha"
            rules={{ validate: validarSenha }}
            render={({ field: { onChange, value } }) => (
              <CampoTexto
                rotulo="Senha"
                placeholder="Mínimo 6 caracteres"
                value={value}
                onChangeText={onChange}
                erro={errors.senha?.message}
                secureTextEntry
              />
            )}
          />

          <Controller
            control={control}
            name="confirmarSenha"
            rules={{
              validate: (valor) => validarConfirmacaoSenha(getValues('senha'), valor),
            }}
            render={({ field: { onChange, value } }) => (
              <CampoTexto
                rotulo="Confirmar Senha"
                placeholder="Repita a senha"
                value={value}
                onChangeText={onChange}
                erro={errors.confirmarSenha?.message}
                secureTextEntry
              />
            )}
          />
        </View>

        <BotaoPrimario
          rotulo="Criar Conta"
          aoTocar={handleSubmit(aoSubmeter)}
          carregando={carregando}
        />

        <TouchableOpacity
          style={estilos.linkContainer}
          onPress={() => router.back()}
        >
          <Text style={estilos.linkTexto}>Já tem uma conta? </Text>
          <Text style={estilos.link}>Entrar</Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  )
}

const estilos = StyleSheet.create({
  flex: {
    flex: 1,
    backgroundColor: cores.branco,
  },
  blobTopEsquerda: {
    position: 'absolute',
    top: -110,
    left: -110,
    width: 290,
    height: 290,
    borderRadius: 145,
    backgroundColor: cores.verdeMusgoPrincipal,
  },
  blobTopDireita: {
    position: 'absolute',
    top: -60,
    left: 100,
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: cores.verdeMusgoEscuro,
    opacity: 0.55,
  },
  blobInferiorDireita: {
    position: 'absolute',
    bottom: -90,
    right: -90,
    width: 260,
    height: 260,
    borderRadius: 130,
    backgroundColor: cores.verdeMusgoPrincipal,
  },
  scroll: {
    flex: 1,
  },
  conteudo: {
    paddingHorizontal: espacamentos.lg,
    paddingTop: 100,
    paddingBottom: espacamentos.xxl,
  },
  cabecalho: {
    alignItems: 'center',
    marginBottom: espacamentos.xl,
  },
  titulo: {
    fontSize: tipografia.tamanhoTituloSecundario,
    fontFamily: tipografia.familiaNegrito,
    color: cores.textoPrimario,
    textAlign: 'center',
    marginBottom: espacamentos.xs,
  },
  subtitulo: {
    fontSize: tipografia.tamanhoCorpo,
    fontFamily: tipografia.familiaBase,
    color: cores.textoPrimario,
    textAlign: 'center',
  },
  formulario: {
    gap: espacamentos.sm,
    marginBottom: espacamentos.md,
  },
  erroGeral: {
    fontSize: tipografia.tamanhoCorpo,
    fontFamily: tipografia.familiaBase,
    color: cores.erro,
    backgroundColor: cores.erroFundo,
    padding: espacamentos.sm,
    borderRadius: espacamentos.bordaRaio,
    marginBottom: espacamentos.md,
    textAlign: 'center',
  },
  linkContainer: {
    marginTop: espacamentos.lg,
    flexDirection: 'row',
    justifyContent: 'center',
  },
  linkTexto: {
    fontSize: tipografia.tamanhoCorpo,
    fontFamily: tipografia.familiaBase,
    color: cores.textoSecundario,
  },
  link: {
    fontSize: tipografia.tamanhoCorpo,
    fontFamily: tipografia.familiaMedio,
    color: cores.verdeMusgoPrincipal,
  },
})
