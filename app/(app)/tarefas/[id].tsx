import { useEffect, useState } from 'react'
import {
  KeyboardAvoidingView, Platform, ScrollView, StyleSheet,
  Text, TouchableOpacity, View, ActivityIndicator, Alert,
} from 'react-native'
import { useLocalSearchParams, useRouter, useNavigation } from 'expo-router'
import { useForm, Controller } from 'react-hook-form'
import { usarAutenticacao } from '@/hooks/usarAutenticacao'
import { usarTarefas } from '@/hooks/usarTarefas'
import { CampoTexto } from '@/componentes/formularios/CampoTexto'
import { BotaoPrimario } from '@/componentes/botoes/BotaoPrimario'
import { SeletorPrioridade } from '@/componentes/tarefas/SeletorPrioridade'
import { SeletorData } from '@/componentes/tarefas/SeletorData'
import { SeletorRecorrencia } from '@/componentes/tarefas/SeletorRecorrencia'
import { SeletorHora } from '@/componentes/tarefas/SeletorHora'
import { DialogConfirmacao } from '@/componentes/tarefas/DialogConfirmacao'
import type { Tarefa, PrioridadeTipo, RecorrenciaTipo } from '@/tipos/Tarefa'
import { validarTitulo } from '@/utils/validacoes'
import { cores } from '@/constantes/cores'
import { tipografia } from '@/constantes/tipografia'
import { espacamentos } from '@/constantes/espacamentos'

interface FormularioTarefa {
  titulo: string
  descricao: string
  prioridade: PrioridadeTipo
  dataVencimento: string | null
  hora: string | null
  recorrencia: RecorrenciaTipo | null
}

export default function TelaFormularioTarefa() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const router = useRouter()
  const navigation = useNavigation()
  const { usuarioAtual } = usarAutenticacao()
  const { tarefas, criarTarefa, alterarTarefa, excluirTarefa } = usarTarefas()

  const ehNova = id === 'nova'
  const tarefaExistente: Tarefa | undefined = ehNova
    ? undefined
    : tarefas.find((t) => t.id === Number(id))

  const [carregando, definirCarregando] = useState(false)
  const [mostraDialog, definirMostraDialog] = useState(false)

  const { control, handleSubmit, setValue, watch, formState: { errors } } = useForm<FormularioTarefa>({
    defaultValues: {
      titulo: tarefaExistente?.titulo ?? '',
      descricao: tarefaExistente?.descricao ?? '',
      prioridade: tarefaExistente?.prioridade ?? 'media',
      dataVencimento: tarefaExistente?.dataVencimento ?? null,
      hora: tarefaExistente?.hora ?? null,
      recorrencia: tarefaExistente?.recorrencia ?? null,
    },
  })

  const prioridade = watch('prioridade')
  const dataVencimento = watch('dataVencimento')
  const hora = watch('hora')
  const recorrencia = watch('recorrencia')

  useEffect(() => {
    navigation.setOptions({
      title: ehNova ? 'Nova tarefa' : 'Editar tarefa',
    })
  }, [ehNova])

  async function aoSubmeter(dados: FormularioTarefa) {
    if (!usuarioAtual) return
    definirCarregando(true)

    const payload = {
      titulo: dados.titulo.trim(),
      descricao: dados.descricao.trim() || undefined,
      prioridade: dados.prioridade,
      dataVencimento: dados.dataVencimento ?? undefined,
      hora: dados.hora ?? undefined,
      recorrencia: dados.recorrencia ?? undefined,
    }

    let resultado
    if (ehNova) {
      resultado = await criarTarefa(usuarioAtual.id, payload)
    } else {
      resultado = await alterarTarefa(Number(id), payload)
    }

    definirCarregando(false)

    if (!resultado.sucesso) {
      Alert.alert('Erro', resultado.erro)
      return
    }

    router.back()
  }

  async function aoExcluir() {
    definirMostraDialog(false)
    definirCarregando(true)
    const resultado = await excluirTarefa(Number(id))
    definirCarregando(false)

    if (!resultado.sucesso) {
      Alert.alert('Erro', resultado.erro)
      return
    }

    router.back()
  }

  if (!ehNova && !tarefaExistente) {
    return (
      <View style={estilos.centro}>
        <ActivityIndicator size="large" color={cores.verdeMusgoPrincipal} />
      </View>
    )
  }

  return (
    <KeyboardAvoidingView
      style={estilos.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        style={estilos.scroll}
        contentContainerStyle={estilos.conteudo}
        keyboardShouldPersistTaps="handled"
      >
        <Controller
          control={control}
          name="titulo"
          rules={{ validate: validarTitulo }}
          render={({ field: { onChange, value } }) => (
            <CampoTexto
              rotulo="Título"
              placeholder="O que precisa ser feito?"
              value={value}
              onChangeText={onChange}
              erro={errors.titulo?.message}
              autoFocus={ehNova}
            />
          )}
        />

        <Controller
          control={control}
          name="descricao"
          render={({ field: { onChange, value } }) => (
            <CampoTexto
              rotulo="Descrição (opcional)"
              placeholder="Adicione mais detalhes..."
              value={value}
              onChangeText={onChange}
              multiline
              numberOfLines={3}
            />
          )}
        />

        <Controller
          control={control}
          name="prioridade"
          render={() => (
            <SeletorPrioridade
              valor={prioridade}
              aoSelecionar={(p) => setValue('prioridade', p)}
            />
          )}
        />

        <Controller
          control={control}
          name="dataVencimento"
          render={() => (
            <SeletorData
              valor={dataVencimento}
              aoSelecionar={(d) => setValue('dataVencimento', d)}
            />
          )}
        />

        <Controller
          control={control}
          name="hora"
          render={() => (
            <SeletorHora
              valor={hora}
              aoSelecionar={(h) => setValue('hora', h)}
            />
          )}
        />

        <Controller
          control={control}
          name="recorrencia"
          render={() => (
            <SeletorRecorrencia
              valor={recorrencia}
              aoSelecionar={(r) => setValue('recorrencia', r)}
            />
          )}
        />

        <BotaoPrimario
          rotulo={ehNova ? 'Criar tarefa' : 'Salvar alterações'}
          aoTocar={handleSubmit(aoSubmeter)}
          carregando={carregando}
        />

        {!ehNova && (
          <TouchableOpacity
            style={estilos.botaoExcluir}
            onPress={() => definirMostraDialog(true)}
          >
            <Text style={estilos.textoExcluir}>Excluir tarefa</Text>
          </TouchableOpacity>
        )}
      </ScrollView>

      <DialogConfirmacao
        visivel={mostraDialog}
        titulo="Excluir tarefa"
        mensagem="Tem certeza que deseja excluir esta tarefa? Esta ação não pode ser desfeita."
        rotuloConfirmar="Excluir"
        aoConfirmar={aoExcluir}
        aoCancelar={() => definirMostraDialog(false)}
        destrutivo
      />
    </KeyboardAvoidingView>
  )
}

const estilos = StyleSheet.create({
  flex: {
    flex: 1,
    backgroundColor: cores.cremePrincipal,
  },
  scroll: {
    flex: 1,
  },
  conteudo: {
    padding: espacamentos.base,
    paddingBottom: espacamentos.xxl,
  },
  centro: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: cores.cremePrincipal,
  },
  botaoExcluir: {
    marginTop: espacamentos.base,
    alignItems: 'center',
    paddingVertical: espacamentos.md,
  },
  textoExcluir: {
    fontSize: tipografia.tamanhoCorpo,
    fontFamily: tipografia.familiaMedio,
    color: cores.erro,
  },
})
