import { useEffect, useState, useMemo } from 'react'
import {
  View, FlatList, StyleSheet, ActivityIndicator, Text,
  TouchableOpacity, TextInput, KeyboardAvoidingView, Platform,
} from 'react-native'
import { useRouter } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { usarAutenticacao } from '@/hooks/usarAutenticacao'
import { usarTarefas } from '@/hooks/usarTarefas'
import { CardTarefa } from '@/componentes/tarefas/CardTarefa'
import { TelaVazia } from '@/componentes/tarefas/TelaVazia'
import type { Tarefa } from '@/tipos/Tarefa'
import { cores } from '@/constantes/cores'
import { tipografia } from '@/constantes/tipografia'
import { espacamentos } from '@/constantes/espacamentos'

export default function TelaHistorico() {
  const router = useRouter()
  const { usuarioAtual } = usarAutenticacao()
  const { tarefas, carregando, carregarTarefas, alternarStatus } = usarTarefas()
  const [termoBusca, definirTermoBusca] = useState('')

  useEffect(() => {
    if (usuarioAtual && !carregando && tarefas.length === 0) {
      carregarTarefas(usuarioAtual.id)
    }
  }, [usuarioAtual])

  const tarefasConcluidas = useMemo(() => {
    let resultado = tarefas.filter((t) => t.status === 'concluida')
    if (termoBusca.trim()) {
      const termo = termoBusca.toLowerCase()
      resultado = resultado.filter((t) => t.titulo.toLowerCase().includes(termo))
    }
    return resultado
  }, [tarefas, termoBusca])

  async function aoAlternarStatus(tarefa: Tarefa) {
    await alternarStatus(tarefa.id, tarefa.status)
  }

  if (carregando) {
    return (
      <View style={estilos.centro}>
        <ActivityIndicator size="large" color={cores.verdeMusgoPrincipal} />
      </View>
    )
  }

  return (
    <KeyboardAvoidingView
      style={estilos.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <View style={estilos.barraBusca}>
        <View style={estilos.campoBuscaContainer}>
          <Ionicons name="search-outline" size={16} color={cores.textoSecundario} />
          <TextInput
            style={estilos.campoBusca}
            placeholder="Buscar no histórico..."
            placeholderTextColor={cores.textoDesabilitado}
            value={termoBusca}
            onChangeText={definirTermoBusca}
            maxLength={100}
            returnKeyType="search"
            clearButtonMode="while-editing"
          />
          {termoBusca.length > 0 && Platform.OS === 'android' ? (
            <TouchableOpacity onPress={() => definirTermoBusca('')} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <Ionicons name="close-circle" size={16} color={cores.textoSecundario} />
            </TouchableOpacity>
          ) : null}
        </View>
      </View>

      <FlatList
        data={tarefasConcluidas}
        keyExtractor={(item) => String(item.id)}
        renderItem={({ item }) => (
          <CardTarefa
            tarefa={item}
            aoTocar={() => router.push(`/(app)/tarefas/${item.id}`)}
            aoAlternarStatus={() => aoAlternarStatus(item)}
          />
        )}
        contentContainerStyle={[
          estilos.lista,
          tarefasConcluidas.length === 0 && estilos.listaVazia,
        ]}
        ListEmptyComponent={
          <TelaVazia
            titulo="Nenhuma tarefa concluída"
            descricao="As tarefas que você concluir aparecerão aqui"
          />
        }
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      />
    </KeyboardAvoidingView>
  )
}

const estilos = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: cores.cremePrincipal,
  },
  centro: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: cores.cremePrincipal,
  },
  barraBusca: {
    paddingHorizontal: espacamentos.base,
    paddingTop: espacamentos.md,
    paddingBottom: espacamentos.sm,
    backgroundColor: cores.cremePrincipal,
    borderBottomWidth: 1,
    borderBottomColor: cores.cremeBorda,
  },
  campoBuscaContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: cores.cremeEscuro,
    borderRadius: espacamentos.bordaRaio,
    paddingHorizontal: espacamentos.sm,
    height: 40,
    gap: espacamentos.xs,
  },
  campoBusca: {
    flex: 1,
    fontSize: tipografia.tamanhoCorpo,
    fontFamily: tipografia.familiaBase,
    color: cores.textoPrimario,
    height: '100%',
  },
  lista: {
    paddingTop: espacamentos.md,
    paddingBottom: espacamentos.xxl,
  },
  listaVazia: {
    flex: 1,
  },
})
