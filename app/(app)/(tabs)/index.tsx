import { useEffect } from 'react'
import {
  View, FlatList, StyleSheet, ActivityIndicator, Text,
  TouchableOpacity, TextInput, KeyboardAvoidingView, Platform,
} from 'react-native'
import { useRouter } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import dayjs from 'dayjs'
import 'dayjs/locale/pt-br'
import { usarAutenticacao } from '@/hooks/usarAutenticacao'
import { usarTarefas } from '@/hooks/usarTarefas'
import { CardTarefa } from '@/componentes/tarefas/CardTarefa'
import { TelaVazia } from '@/componentes/tarefas/TelaVazia'
import type { Tarefa, FiltroTipo } from '@/tipos/Tarefa'
import { cores } from '@/constantes/cores'
import { tipografia } from '@/constantes/tipografia'
import { espacamentos } from '@/constantes/espacamentos'

dayjs.locale('pt-br')

const abas: Array<{ valor: FiltroTipo; rotulo: string }> = [
  { valor: 'pendentes', rotulo: 'Pendentes' },
  { valor: 'todas', rotulo: 'Todas' },
]

function CabecalhoData({ nome }: { nome: string }) {
  const hoje = dayjs()
  const diaSemana = hoje.format('dddd')
  const diaSemanaCapitalizado = diaSemana.charAt(0).toUpperCase() + diaSemana.slice(1)
  const dataFormatada = hoje.format('D [de] MMMM [de] YYYY')

  return (
    <View style={estilos.cabecalhoData}>
      <View>
        <Text style={estilos.saudacao}>Olá, {nome.split(' ')[0]} 👋</Text>
        <Text style={estilos.diaSemana}>{diaSemanaCapitalizado}</Text>
        <Text style={estilos.dataHoje}>{dataFormatada}</Text>
      </View>
    </View>
  )
}

export default function TelaListaTarefas() {
  const router = useRouter()
  const { usuarioAtual } = usarAutenticacao()
  const {
    tarefas, tarefasFiltradas, carregando, erro,
    carregarTarefas, alternarStatus,
    filtroAtivo, termoBusca, definirFiltro, definirBusca,
  } = usarTarefas()

  useEffect(() => {
    if (usuarioAtual) {
      carregarTarefas(usuarioAtual.id)
    }
  }, [usuarioAtual])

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

  const tarefasPendentes = tarefasFiltradas.filter((t) =>
    filtroAtivo === 'todas' ? true : t.status === 'pendente'
  )

  const listaVaziaComTarefas = tarefasFiltradas.length === 0 && tarefas.length > 0
  const listaCompletamenteVazia = tarefas.filter((t) => t.status === 'pendente').length === 0

  return (
    <KeyboardAvoidingView
      style={estilos.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      {erro ? <Text style={estilos.erro}>{erro}</Text> : null}

      <CabecalhoData nome={usuarioAtual?.nome ?? 'Usuário'} />

      <View style={estilos.barraFiltros}>
        <View style={estilos.campoBuscaContainer}>
          <Ionicons name="search-outline" size={16} color={cores.textoSecundario} />
          <TextInput
            style={estilos.campoBusca}
            placeholder="Buscar tarefa..."
            placeholderTextColor={cores.textoDesabilitado}
            value={termoBusca}
            onChangeText={definirBusca}
            maxLength={100}
            returnKeyType="search"
            clearButtonMode="while-editing"
          />
          {termoBusca.length > 0 && Platform.OS === 'android' ? (
            <TouchableOpacity onPress={() => definirBusca('')} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <Ionicons name="close-circle" size={16} color={cores.textoSecundario} />
            </TouchableOpacity>
          ) : null}
        </View>

        <View style={estilos.abasContainer}>
          {abas.map((aba) => (
            <TouchableOpacity
              key={aba.valor}
              style={[estilos.aba, filtroAtivo === aba.valor && estilos.abaAtiva]}
              onPress={() => definirFiltro(aba.valor)}
              activeOpacity={0.7}
            >
              <Text style={[estilos.abaTexto, filtroAtivo === aba.valor && estilos.abaTextoAtivo]}>
                {aba.rotulo}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <FlatList
        data={tarefasFiltradas}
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
          tarefasFiltradas.length === 0 && estilos.listaVazia,
        ]}
        ListEmptyComponent={
          listaCompletamenteVazia ? (
            <TelaVazia
              titulo="Nenhuma tarefa pendente"
              descricao="Toque no botão + para criar sua primeira tarefa"
            />
          ) : listaVaziaComTarefas ? (
            <TelaVazia
              titulo="Nenhuma tarefa encontrada"
              descricao="Tente ajustar o filtro ou a busca"
            />
          ) : null
        }
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      />

      <TouchableOpacity
        style={estilos.fab}
        onPress={() => router.push('/(app)/tarefas/nova')}
        activeOpacity={0.8}
        accessibilityLabel="Criar nova tarefa"
      >
        <Ionicons name="add" size={28} color={cores.branco} />
      </TouchableOpacity>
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
  erro: {
    fontSize: tipografia.tamanhoCorpo,
    fontFamily: tipografia.familiaBase,
    color: cores.erro,
    backgroundColor: cores.erroFundo,
    padding: espacamentos.sm,
    margin: espacamentos.base,
    borderRadius: espacamentos.bordaRaio,
    textAlign: 'center',
  },
  cabecalhoData: {
    paddingHorizontal: espacamentos.base,
    paddingTop: espacamentos.lg,
    paddingBottom: espacamentos.md,
    backgroundColor: cores.verdeMusgoPrincipal,
  },
  saudacao: {
    fontSize: tipografia.tamanhoCorpo,
    fontFamily: tipografia.familiaBase,
    color: 'rgba(255,255,255,0.75)',
    marginBottom: 2,
  },
  diaSemana: {
    fontSize: tipografia.tamanhoTituloSecundario,
    fontFamily: tipografia.familiaNegrito,
    color: cores.branco,
    lineHeight: 28,
  },
  dataHoje: {
    fontSize: tipografia.tamanhoCaption,
    fontFamily: tipografia.familiaBase,
    color: 'rgba(255,255,255,0.65)',
    marginTop: 2,
  },
  barraFiltros: {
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
    marginBottom: espacamentos.sm,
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
  abasContainer: {
    flexDirection: 'row',
    gap: espacamentos.xs,
  },
  aba: {
    flex: 1,
    paddingVertical: espacamentos.sm,
    borderRadius: espacamentos.bordaRaio,
    alignItems: 'center',
    backgroundColor: cores.cremeEscuro,
  },
  abaAtiva: {
    backgroundColor: cores.verdeMusgoPrincipal,
  },
  abaTexto: {
    fontSize: tipografia.tamanhoCaption,
    fontFamily: tipografia.familiaMedio,
    color: cores.textoSecundario,
  },
  abaTextoAtivo: {
    color: cores.branco,
  },
  lista: {
    paddingTop: espacamentos.md,
    paddingBottom: espacamentos.xxl + espacamentos.alturaFab,
  },
  listaVazia: {
    flex: 1,
  },
  fab: {
    position: 'absolute',
    right: espacamentos.lg,
    bottom: espacamentos.xl,
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: cores.verdeMusgoPrincipal,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
  },
})
