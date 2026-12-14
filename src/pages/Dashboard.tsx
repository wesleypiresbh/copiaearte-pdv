import { useEffect, useState } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { supabase } from '../lib/supabase'
import { Link } from 'react-router-dom'
import {
  LogOut, FileText, Clock, Users, DollarSign, X, CheckCircle2, Key,
  Printer, Calendar, Receipt, AlertTriangle
} from 'lucide-react'

interface ComandaAberta {
  id: string
  numero: number
  cliente: string
  total: number
  created_at: string
  forma_pagamento?: string
  a_faturar?: boolean
  faturar_cliente?: string
  data_vencimento?: string
  profiles: { nome: string } | null
}

interface ComandaRecebida {
  id: string
  numero: number
  cliente: string
  total: number
  data: string
  forma_pagamento: string
  pix_titular?: string
  card_brand?: string
  created_at: string
  profiles: { nome: string } | null
}

interface ItemComanda {
  id: string
  servico_nome: string
  formato: string
  gramatura: string
  tipo_ou_cor: string
  quantidade: number
  valor_unitario: number
  valor_total: number
}

type FiltroData = 'hoje' | '7dias' | '30dias' | 'personalizado'

// Data (YYYY-MM-DD) de hoje + N dias, usando fuso LOCAL (evita bug de UTC)
function dataLocalMaisDias(dias: number): string {
  const d = new Date()
  d.setDate(d.getDate() + dias)
  const yyyy = d.getFullYear()
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  const dd = String(d.getDate()).padStart(2, '0')
  return `${yyyy}-${mm}-${dd}`
}

// "YYYY-MM-DD" -> "DD/MM/YYYY" (split manual, imune a fuso)
function formatDateBR(iso?: string): string {
  if (!iso) return ''
  const [y, m, d] = iso.split('-')
  if (!y || !m || !d) return iso
  return `${d}/${m}/${y}`
}

// Quantos dias faltam para o vencimento (negativo = vencido)
function diasAteVencimento(iso?: string): number | null {
  if (!iso) return null
  const [y, m, d] = iso.split('-').map(Number)
  if (!y || !m || !d) return null
  const due = new Date(y, m - 1, d)
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  return Math.round((due.getTime() - today.getTime()) / 86400000)
}

export default function Dashboard() {
  const { perfil } = useAuth()

  const [abaComandas, setAbaComandas] = useState<'abertas' | 'recebidas'>('abertas')

  // Fila do caixa (abertas)
  const [comandasAbertas, setComandasAbertas] = useState<ComandaAberta[]>([])
  const [comandaSelecionada, setComandaSelecionada] = useState<ComandaAberta | null>(null)
  const [formaPagamento, setFormaPagamento] = useState('Dinheiro')
  const [pixTitular, setPixTitular] = useState('')
  const [cardBrand, setCardBrand] = useState('')
  const [faturarCliente, setFaturarCliente] = useState('')
  const [dataVencimento, setDataVencimento] = useState(dataLocalMaisDias(30))
  const [processandoPagamento, setProcessandoPagamento] = useState(false)

  // Recebidas
  const [comandasRecebidas, setComandasRecebidas] = useState<ComandaRecebida[]>([])
  const [filtroData, setFiltroData] = useState<FiltroData>('hoje')
  const [dataInicio, setDataInicio] = useState(new Date().toISOString().split('T')[0])
  const [dataFim, setDataFim] = useState(new Date().toISOString().split('T')[0])
  const [carregandoRecebidas, setCarregandoRecebidas] = useState(false)

  // Recibo / Relatório
  const [recibo, setRecibo] = useState<{ comanda: ComandaRecebida; itens: ItemComanda[] } | null>(null)
  const [relatorioAberto, setRelatorioAberto] = useState(false)

  const [faturamentoHoje, setFaturamentoHoje] = useState(0)

  const resetPaymentForm = () => {
    setFormaPagamento('Dinheiro')
    setPixTitular('')
    setCardBrand('')
    setFaturarCliente('')
    setDataVencimento(dataLocalMaisDias(30))
  }

  const abrirModalPagamento = (comanda: ComandaAberta) => {
    // Sempre começa em Dinheiro (caso mais comum).
    // Se a comanda já foi faturada, pré-preenche os campos de faturamento
    // para facilitar uma eventual edição (caso o caixa selecione "A Faturar").
    setFormaPagamento('Dinheiro')
    setPixTitular('')
    setCardBrand('')
    setFaturarCliente(comanda.faturar_cliente || '')
    setDataVencimento(comanda.data_vencimento || dataLocalMaisDias(30))
    setComandaSelecionada(comanda)
  }

  const fecharModalPagamento = () => {
    setComandaSelecionada(null)
    resetPaymentForm()
  }

  const fetchComandas = async () => {
    if (perfil?.role === 'atendente') return
    const { data } = await supabase
      .from('comandas')
      .select('*, profiles(nome)')
      .eq('status', 'aberta')
      .order('created_at', { ascending: true })
    if (data) setComandasAbertas(data as any)
  }

  const fetchComandasRecebidas = async () => {
    if (perfil?.role === 'atendente') return
    setCarregandoRecebidas(true)
    let query = supabase.from('comandas').select('*, profiles(nome)').eq('status', 'paga')
    if (filtroData === 'hoje') {
      query = query.eq('data', new Date().toISOString().split('T')[0])
    } else if (filtroData === '7dias') {
      query = query.gte('data', new Date(Date.now() - 7 * 86400000).toISOString().split('T')[0])
    } else if (filtroData === '30dias') {
      query = query.gte('data', new Date(Date.now() - 30 * 86400000).toISOString().split('T')[0])
    } else {
      query = query.gte('data', dataInicio).lte('data', dataFim)
    }
    const { data } = await query.order('data', { ascending: false }).order('numero', { ascending: false })
    if (data) setComandasRecebidas(data as any)
    setCarregandoRecebidas(false)
  }

  const fetchItensComanda = async (comandaId: string): Promise<ItemComanda[]> => {
    const { data } = await supabase
      .from('comanda_itens')
      .select('*')
      .eq('comanda_id', comandaId)
      .order('id', { ascending: true })
    return (data as ItemComanda[]) || []
  }

  const fetchFaturamento = async () => {
    if (perfil?.role === 'atendente') return
    const hoje = new Date().toISOString().split('T')[0]
    const { data } = await supabase.from('comandas').select('total').eq('status', 'paga').eq('data', hoje)
    if (data) setFaturamentoHoje(data.reduce((acc, curr) => acc + Number(curr.total), 0))
  }

  useEffect(() => {
    fetchComandas()
    fetchFaturamento()
    if (abaComandas === 'recebidas') fetchComandasRecebidas()
    const channel = supabase.channel('dashboard-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'comandas' }, () => {
        fetchComandas()
        fetchFaturamento()
        if (abaComandas === 'recebidas') fetchComandasRecebidas()
      })
      .subscribe()
    return () => { supabase.removeChannel(channel) }
  }, [perfil, abaComandas, filtroData, dataInicio, dataFim])

  const handleLogout = async () => { await supabase.auth.signOut() }

  const handlePagarComanda = async () => {
    if (!comandaSelecionada) return

    // Validação condicional
    if (formaPagamento === 'PIX' && !pixTitular.trim()) {
      alert('Informe o nome do titular do PIX.')
      return
    }
    if (
      (formaPagamento === 'Cartão de Crédito' || formaPagamento === 'Cartão de Débito') &&
      !cardBrand
    ) {
      alert('Selecione a bandeira do cartão.')
      return
    }
    if (formaPagamento === 'A Faturar') {
      if (!faturarCliente.trim()) {
        alert('Informe o nome do cliente para faturar.')
        return
      }
      if (!dataVencimento) {
        alert('Informe a data de vencimento.')
        return
      }
    }

    setProcessandoPagamento(true)

    // 🔸 A FATURAR: mantém status 'aberta', marca flag e não entra no faturamento
    if (formaPagamento === 'A Faturar') {
      const { error } = await supabase
        .from('comandas')
        .update({
          a_faturar: true,
          faturar_cliente: faturarCliente.trim(),
          data_vencimento: dataVencimento,
          forma_pagamento: 'A Faturar',
        })
        .eq('id', comandaSelecionada.id)

      if (error) {
        alert('Erro ao faturar comanda: ' + error.message)
      } else {
        fecharModalPagamento()
        fetchComandas()
      }
      setProcessandoPagamento(false)
      return
    }

    // 🔸 PAGAMENTO REAL: fecha a comanda
    const update: Record<string, unknown> = {
      status: 'paga',
      forma_pagamento: formaPagamento,
      a_faturar: false,
    }
    if (formaPagamento === 'PIX') update.pix_titular = pixTitular.trim()
    if (formaPagamento === 'Cartão de Crédito' || formaPagamento === 'Cartão de Débito') {
      update.card_brand = cardBrand
    }

    const { error } = await supabase
      .from('comandas')
      .update(update)
      .eq('id', comandaSelecionada.id)

    if (error) {
      alert('Erro ao processar pagamento: ' + error.message)
    } else {
      fecharModalPagamento()
      fetchComandas()
      fetchFaturamento()
      if (abaComandas === 'recebidas') fetchComandasRecebidas()
    }
    setProcessandoPagamento(false)
  }

  const handleAbrirRecibo = async (comanda: ComandaRecebida) => {
    const itens = await fetchItensComanda(comanda.id)
    setRecibo({ comanda, itens })
  }

  const formatCurrency = (val: number) => val.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
  const formatTime = (date: string) => new Date(date).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
  const formatDate = (date: string) => new Date(date).toLocaleDateString('pt-BR')

  const totalPeriodo = comandasRecebidas.reduce((acc, c) => acc + Number(c.total), 0)

  const isCartao = formaPagamento === 'Cartão de Crédito' || formaPagamento === 'Cartão de Débito'

  // Helpers visuais do vencimento
  const dueBadgeClass = (iso?: string) => {
    const dias = diasAteVencimento(iso)
    if (dias === null) return 'bg-amber-100 text-amber-800'
    if (dias < 0) return 'bg-red-100 text-red-800'
    if (dias <= 7) return 'bg-orange-100 text-orange-800'
    return 'bg-amber-100 text-amber-800'
  }

  const dueBadgeText = (iso?: string) => {
    const dias = diasAteVencimento(iso)
    if (dias === null) return ''
    if (dias < 0) return ` • Vencido há ${Math.abs(dias)}d`
    if (dias === 0) return ' • Vence hoje'
    if (dias <= 7) return ` • Vence em ${dias}d`
    return ''
  }

  return (
    <div className="min-h-screen bg-gray-50 p-4 md:p-8">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 bg-white p-6 rounded-lg shadow-sm border border-gray-100 gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-800">Olá, {perfil?.nome}</h1>
            <p className="text-gray-500 capitalize">Perfil: <strong className="text-blue-600">{perfil?.role}</strong></p>
          </div>
          <button onClick={handleLogout} className="flex items-center gap-2 text-red-600 hover:text-red-700 font-medium px-4 py-2 rounded-md hover:bg-red-50 transition-colors">
            <LogOut size={18} /> Sair
          </button>
        </div>

        {/* Cards de Ações */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
          {(perfil?.role === 'atendente' || perfil?.role === 'gerente') && (
            <Link to="/comanda" className="bg-white p-6 rounded-lg shadow-sm hover:shadow-md transition-shadow border border-gray-100 flex flex-col items-center justify-center h-40 text-center group">
              <div className="bg-blue-100 p-3 rounded-full mb-3 group-hover:bg-blue-200 transition-colors">
                <FileText size={28} className="text-blue-600" />
              </div>
              <span className="text-lg font-semibold text-gray-700">Nova Comanda</span>
              <span className="text-sm text-gray-400 mt-1">Lançar novos serviços</span>
            </Link>
          )}
          {perfil?.role === 'gerente' && (
            <Link to="/usuarios" className="bg-white p-6 rounded-lg shadow-sm hover:shadow-md transition-shadow border border-gray-100 flex flex-col items-center justify-center h-40 text-center group">
              <div className="bg-purple-100 p-3 rounded-full mb-3 group-hover:bg-purple-200 transition-colors">
                <Users size={28} className="text-purple-600" />
              </div>
              <span className="text-lg font-semibold text-gray-700">Gestão de Usuários</span>
              <span className="text-sm text-gray-400 mt-1">Gerenciar a equipe</span>
            </Link>
          )}
          <Link to="/trocar-senha" className="bg-white p-6 rounded-lg shadow-sm hover:shadow-md transition-shadow border border-gray-100 flex flex-col items-center justify-center h-40 text-center group">
            <div className="bg-gray-100 p-3 rounded-full mb-3 group-hover:bg-gray-200 transition-colors">
              <Key size={28} className="text-gray-600" />
            </div>
            <span className="text-lg font-semibold text-gray-700">Alterar Senha</span>
            <span className="text-sm text-gray-400 mt-1">Segurança da conta</span>
          </Link>
          {(perfil?.role === 'caixa' || perfil?.role === 'gerente') && (
            <div className="bg-white p-6 rounded-lg shadow-sm border border-green-200 bg-green-50 flex flex-col items-center justify-center h-40 text-center">
              <div className="bg-green-200 p-3 rounded-full mb-3">
                <DollarSign size={28} className="text-green-700" />
              </div>
              <span className="text-sm text-green-700 font-medium mb-1">Faturamento de Hoje</span>
              <span className="text-2xl font-bold text-green-800">{formatCurrency(faturamentoHoje)}</span>
            </div>
          )}
        </div>

        {/* Seção de Comandas (Caixa/Gerente) */}
        {(perfil?.role === 'caixa' || perfil?.role === 'gerente') && (
          <div className="bg-white rounded-lg shadow-sm border border-gray-100 overflow-hidden">
            {/* Abas */}
            <div className="bg-gray-50 border-b border-gray-200 flex">
              <button
                onClick={() => setAbaComandas('abertas')}
                className={`flex-1 px-4 py-3 font-semibold text-sm flex items-center justify-center gap-2 transition-colors ${
                  abaComandas === 'abertas'
                    ? 'bg-white text-orange-600 border-b-2 border-orange-500'
                    : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                <Clock size={16} className="text-orange-500" />
                Aguardando Pagamento
                <span className="bg-orange-100 text-orange-800 text-xs font-bold px-2 py-0.5 rounded-full ml-1">
                  {comandasAbertas.length}
                </span>
              </button>
              <button
                onClick={() => setAbaComandas('recebidas')}
                className={`flex-1 px-4 py-3 font-semibold text-sm flex items-center justify-center gap-2 transition-colors ${
                  abaComandas === 'recebidas'
                    ? 'bg-white text-green-600 border-b-2 border-green-500'
                    : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                <CheckCircle2 size={16} className="text-green-500" />
                Recebidas
                <span className="bg-green-100 text-green-800 text-xs font-bold px-2 py-0.5 rounded-full ml-1">
                  {comandasRecebidas.length}
                </span>
              </button>
            </div>

            <div className="max-h-[500px] overflow-y-auto">
              {abaComandas === 'abertas' ? (
                comandasAbertas.length === 0 ? (
                  <div className="p-8 text-center text-gray-400">Nenhuma comanda em aberto no momento.</div>
                ) : (
                  <ul className="divide-y divide-gray-100">
                    {comandasAbertas.map(comanda => (
                      <li key={comanda.id} className="p-4 hover:bg-gray-50 transition-colors flex justify-between items-center">
                        <div>
                          <p className="font-bold text-gray-800 flex items-center gap-2 flex-wrap">
                            Comanda #{comanda.numero.toString().padStart(3, '0')} - {comanda.cliente}
                            {comanda.a_faturar && (
                              <span className={`inline-flex items-center gap-1 ${dueBadgeClass(comanda.data_vencimento)} text-[10px] font-bold px-2 py-0.5 rounded-full`}>
                                {diasAteVencimento(comanda.data_vencimento) !== null && (diasAteVencimento(comanda.data_vencimento) as number) < 0
                                  ? <AlertTriangle size={10} />
                                  : <Receipt size={10} />}
                                Faturado / A receber{dueBadgeText(comanda.data_vencimento)}
                              </span>
                            )}
                          </p>
                          <p className="text-xs text-gray-500">
                            Atendente: {comanda.profiles?.nome || 'Desconhecido'} • {formatTime(comanda.created_at)}
                            {comanda.a_faturar && comanda.faturar_cliente && (
                              <> • Faturado para: <strong className="text-amber-700">{comanda.faturar_cliente}</strong></>
                            )}
                            {comanda.a_faturar && comanda.data_vencimento && (
                              <> • Vencimento: <strong className={
                                (diasAteVencimento(comanda.data_vencimento) as number) < 0
                                  ? 'text-red-700'
                                  : (diasAteVencimento(comanda.data_vencimento) as number) <= 7
                                    ? 'text-orange-700'
                                    : 'text-amber-700'
                              }>{formatDateBR(comanda.data_vencimento)}</strong></>
                            )}
                          </p>
                        </div>
                        <div className="text-right flex items-center gap-4">
                          <span className="font-bold text-lg text-gray-800">{formatCurrency(comanda.total)}</span>
                          <button
                            onClick={() => abrirModalPagamento(comanda)}
                            className="bg-green-100 text-green-700 hover:bg-green-200 px-3 py-1.5 rounded-md text-sm font-bold transition-colors flex items-center gap-1 shadow-sm"
                          >
                            <DollarSign size={14} /> Receber
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )
              ) : (
                <div>
                  {/* Filtros */}
                  <div className="p-4 border-b border-gray-100 bg-gray-50/50 flex flex-wrap items-center gap-3">
                    <Calendar size={16} className="text-gray-500" />
                    <div className="flex flex-wrap gap-1">
                      {(['hoje', '7dias', '30dias', 'personalizado'] as FiltroData[]).map(f => (
                        <button
                          key={f}
                          onClick={() => setFiltroData(f)}
                          className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${
                            filtroData === f
                              ? 'bg-green-600 text-white'
                              : 'bg-white border border-gray-300 text-gray-600 hover:bg-gray-100'
                          }`}
                        >
                          {f === 'hoje' ? 'Hoje' : f === '7dias' ? '7 dias' : f === '30dias' ? '30 dias' : 'Personalizado'}
                        </button>
                      ))}
                    </div>
                    {filtroData === 'personalizado' && (
                      <>
                        <input type="date" value={dataInicio} onChange={e => setDataInicio(e.target.value)} className="px-2 py-1 border border-gray-300 rounded text-xs" />
                        <span className="text-gray-400 text-xs">até</span>
                        <input type="date" value={dataFim} onChange={e => setDataFim(e.target.value)} className="px-2 py-1 border border-gray-300 rounded text-xs" />
                      </>
                    )}
                    <div className="ml-auto flex items-center gap-3">
                      <span className="text-xs text-gray-500">Total: <strong className="text-green-700">{formatCurrency(totalPeriodo)}</strong></span>
                      {comandasRecebidas.length > 0 && (
                        <button
                          onClick={() => setRelatorioAberto(true)}
                          className="flex items-center gap-1 px-3 py-1.5 bg-blue-600 text-white rounded-md text-xs font-semibold hover:bg-blue-700 transition-colors"
                        >
                          <Printer size={14} /> Relatório
                        </button>
                      )}
                    </div>
                  </div>

                  {carregandoRecebidas ? (
                    <div className="p-8 text-center text-gray-400">Carregando...</div>
                  ) : comandasRecebidas.length === 0 ? (
                    <div className="p-8 text-center text-gray-400">Nenhuma comanda recebida no período selecionado.</div>
                  ) : (
                    <ul className="divide-y divide-gray-100">
                      {comandasRecebidas.map(comanda => (
                        <li key={comanda.id} className="p-4 hover:bg-gray-50 transition-colors flex justify-between items-center">
                          <div>
                            <p className="font-bold text-gray-800">
                              Comanda #{comanda.numero.toString().padStart(3, '0')} - {comanda.cliente}
                            </p>
                            <p className="text-xs text-gray-500">
                              {formatDate(comanda.data)} • {comanda.forma_pagamento || '—'}
                              {comanda.card_brand ? ` (${comanda.card_brand})` : ''}
                              {comanda.pix_titular ? ` • Titular: ${comanda.pix_titular}` : ''}
                              {' • '}Atendente: {comanda.profiles?.nome || '—'}
                            </p>
                          </div>
                          <div className="text-right flex items-center gap-3">
                            <span className="font-bold text-lg text-gray-800">{formatCurrency(comanda.total)}</span>
                            <button
                              onClick={() => handleAbrirRecibo(comanda)}
                              className="bg-blue-100 text-blue-700 hover:bg-blue-200 px-3 py-1.5 rounded-md text-sm font-bold transition-colors flex items-center gap-1 shadow-sm"
                            >
                              <Printer size={14} /> Recibo
                            </button>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* MODAL DE PAGAMENTO */}
      {comandaSelecionada && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-md overflow-hidden">
            <div className="bg-gray-50 p-4 border-b border-gray-200 flex justify-between items-center">
              <h3 className="font-bold text-gray-800 flex items-center gap-2">
                <CheckCircle2 className="text-green-500" size={20} />
                {formaPagamento === 'A Faturar' ? 'Faturar Comanda' : 'Finalizar Pagamento'}
              </h3>
              <button onClick={fecharModalPagamento} className="text-gray-400 hover:text-gray-600"><X size={20} /></button>
            </div>
            <div className="p-6 space-y-4">
              <div className="text-center pb-4 border-b border-gray-100">
                <p className="text-sm text-gray-500 mb-1">Cliente: <strong className="text-gray-800">{comandaSelecionada.cliente}</strong></p>
                <p className="text-3xl font-bold text-green-600">{formatCurrency(comandaSelecionada.total)}</p>
              </div>

              {comandaSelecionada.a_faturar && (
                <div className="bg-amber-50 border border-amber-200 rounded-md p-3 text-xs text-amber-800">
                  <strong>Comanda já faturada</strong> para{' '}
                  <strong>{comandaSelecionada.faturar_cliente}</strong>
                  {comandaSelecionada.data_vencimento && (
                    <> — vencimento em <strong>{formatDateBR(comandaSelecionada.data_vencimento)}</strong></>
                  )}
                  . Receba o pagamento normalmente abaixo (ou selecione "A Faturar"
                  novamente para atualizar cliente e vencimento).
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Forma de Pagamento</label>
                <select
                  value={formaPagamento}
                  onChange={(e) => setFormaPagamento(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="Dinheiro">Dinheiro</option>
                  <option value="PIX">PIX</option>
                  <option value="Cartão de Crédito">Cartão de Crédito</option>
                  <option value="Cartão de Débito">Cartão de Débito</option>
                  <option value="A Faturar">A Faturar</option>
                </select>
              </div>

              {formaPagamento === 'PIX' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Nome do titular (PIX)</label>
                  <input
                    type="text"
                    value={pixTitular}
                    onChange={(e) => setPixTitular(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                    placeholder="Ex.: João da Silva"
                    autoFocus
                  />
                </div>
              )}

              {isCartao && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Bandeira</label>
                  <select
                    value={cardBrand}
                    onChange={(e) => setCardBrand(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                  >
                    <option value="">Selecione...</option>
                    <option value="VISA">VISA</option>
                    <option value="ELO">ELO</option>
                    <option value="MASTER">MASTER</option>
                  </select>
                </div>
              )}

              {formaPagamento === 'A Faturar' && (
                <>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Nome do cliente</label>
                    <input
                      type="text"
                      value={faturarCliente}
                      onChange={(e) => setFaturarCliente(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                      placeholder="Ex.: Gráfica XYZ Ltda."
                      autoFocus
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Data de vencimento</label>
                    <input
                      type="date"
                      value={dataVencimento}
                      onChange={(e) => setDataVencimento(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                    />
                    <p className="text-xs text-gray-400 mt-1">
                      Padrão: 30 dias corridos ({formatDateBR(dataLocalMaisDias(30))})
                    </p>
                  </div>
                  <p className="text-xs text-amber-700">
                    A comanda permanecerá em "Aguardando Pagamento" com o marcador{' '}
                    <strong>Faturado / A receber</strong> e <strong>não</strong> entrará no faturamento do dia.
                  </p>
                </>
              )}
            </div>
            <div className="bg-gray-50 p-4 border-t border-gray-200 flex gap-3">
              <button onClick={fecharModalPagamento} className="flex-1 py-2 px-4 bg-white border border-gray-300 rounded-md text-gray-700 font-medium hover:bg-gray-50 transition-colors">Cancelar</button>
              <button
                onClick={handlePagarComanda}
                disabled={processandoPagamento}
                className={`flex-1 py-2 px-4 text-white rounded-md font-bold transition-colors disabled:opacity-50 flex items-center justify-center gap-2 ${
                  formaPagamento === 'A Faturar'
                    ? 'bg-amber-600 hover:bg-amber-700'
                    : 'bg-green-600 hover:bg-green-700'
                }`}
              >
                {processandoPagamento
                  ? 'Processando...'
                  : formaPagamento === 'A Faturar'
                    ? 'Confirmar Faturamento'
                    : 'Confirmar Recebimento'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL DE RECIBO */}
      {recibo && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-md overflow-hidden">
            <div className="bg-gray-50 p-4 border-b border-gray-200 flex justify-between items-center no-print">
              <h3 className="font-bold text-gray-800 flex items-center gap-2">
                <Receipt className="text-blue-600" size={20} /> Recibo #{recibo.comanda.numero.toString().padStart(3, '0')}
              </h3>
              <button onClick={() => setRecibo(null)} className="text-gray-400 hover:text-gray-600"><X size={20} /></button>
            </div>
            <div className="p-6 print-area">
              <div className="text-center border-b-2 border-dashed border-gray-300 pb-4 mb-4">
                <h2 className="text-xl font-bold text-gray-800">CÓPIA &amp; ARTE</h2>
                <p className="text-xs text-gray-500">Soluções Gráficas</p>
                <p className="text-xs text-gray-500 mt-1">Recibo de Pagamento</p>
              </div>
              <div className="space-y-1 text-sm mb-4">
                <div className="flex justify-between"><span className="text-gray-500">Nº Comanda:</span><span className="font-bold">#{recibo.comanda.numero.toString().padStart(3, '0')}</span></div>
                <div className="flex justify-between"><span className="text-gray-500">Data:</span><span>{formatDate(recibo.comanda.data)} {formatTime(recibo.comanda.created_at)}</span></div>
                <div className="flex justify-between"><span className="text-gray-500">Cliente:</span><span className="font-semibold">{recibo.comanda.cliente}</span></div>
                <div className="flex justify-between"><span className="text-gray-500">Atendente:</span><span>{recibo.comanda.profiles?.nome || '—'}</span></div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Pagamento:</span>
                  <span className="font-semibold">
                    {recibo.comanda.forma_pagamento || '—'}
                    {recibo.comanda.card_brand ? ` (${recibo.comanda.card_brand})` : ''}
                  </span>
                </div>
                {recibo.comanda.pix_titular && (
                  <div className="flex justify-between">
                    <span className="text-gray-500">Titular PIX:</span>
                    <span>{recibo.comanda.pix_titular}</span>
                  </div>
                )}
              </div>
              <div className="border-t-2 border-dashed border-gray-300 pt-3 mb-3">
                <p className="text-xs font-bold text-gray-600 uppercase mb-2">Itens</p>
                {recibo.itens.length === 0 ? (
                  <p className="text-xs text-gray-400 italic">Sem detalhes de itens.</p>
                ) : (
                  <div className="space-y-2">
                    {recibo.itens.map(item => (
                      <div key={item.id} className="text-xs">
                        <div className="font-semibold text-gray-800">{item.servico_nome}</div>
                        <div className="text-gray-500 pl-2">
                          {item.formato}{item.gramatura ? ` • ${item.gramatura}` : ''}{item.tipo_ou_cor ? ` • ${item.tipo_ou_cor}` : ''}
                        </div>
                        <div className="flex justify-between mt-0.5">
                          <span className="text-gray-500">{item.quantidade} x {formatCurrency(item.valor_unitario)}</span>
                          <span className="font-semibold">{formatCurrency(item.valor_total)}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <div className="border-t-2 border-dashed border-gray-300 pt-3">
                <div className="flex justify-between items-center">
                  <span className="text-sm font-bold text-gray-700">TOTAL</span>
                  <span className="text-2xl font-bold text-green-700">{formatCurrency(recibo.comanda.total)}</span>
                </div>
              </div>
              <div className="text-center mt-6 pt-4 border-t border-gray-200">
                <p className="text-xs text-gray-500">Obrigado pela preferência!</p>
                <p className="text-[10px] text-gray-400 mt-1">Gerado em {new Date().toLocaleString('pt-BR')}</p>
              </div>
            </div>
            <div className="bg-gray-50 p-4 border-t border-gray-200 flex gap-3 no-print">
              <button onClick={() => setRecibo(null)} className="flex-1 py-2 px-4 bg-white border border-gray-300 rounded-md text-gray-700 font-medium hover:bg-gray-50 transition-colors">Fechar</button>
              <button onClick={() => window.print()} className="flex-1 py-2 px-4 bg-blue-600 text-white rounded-md font-bold hover:bg-blue-700 transition-colors flex items-center justify-center gap-2">
                <Printer size={16} /> Imprimir
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL DE RELATÓRIO */}
      {relatorioAberto && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl overflow-hidden">
            <div className="bg-gray-50 p-4 border-b border-gray-200 flex justify-between items-center no-print">
              <h3 className="font-bold text-gray-800 flex items-center gap-2"><Receipt className="text-blue-600" size={20} /> Relatório de Recebidas</h3>
              <button onClick={() => setRelatorioAberto(false)} className="text-gray-400 hover:text-gray-600"><X size={20} /></button>
            </div>
            <div className="p-6 print-area">
              <div className="text-center border-b-2 border-dashed border-gray-300 pb-4 mb-4">
                <h2 className="text-xl font-bold text-gray-800">CÓPIA &amp; ARTE</h2>
                <p className="text-xs text-gray-500">Relatório de Comandas Recebidas</p>
                <p className="text-xs text-gray-500 mt-1">
                  {filtroData === 'personalizado' ? `${formatDate(dataInicio)} a ${formatDate(dataFim)}` : `Período: ${filtroData === 'hoje' ? 'Hoje' : filtroData === '7dias' ? 'Últimos 7 dias' : 'Últimos 30 dias'}`}
                </p>
              </div>
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-gray-300 text-gray-600">
                    <th className="text-left py-1">Nº</th>
                    <th className="text-left py-1">Cliente</th>
                    <th className="text-left py-1">Pagto</th>
                    <th className="text-right py-1">Valor</th>
                  </tr>
                </thead>
                <tbody>
                  {comandasRecebidas.map(c => (
                    <tr key={c.id} className="border-b border-gray-100">
                      <td className="py-1">#{c.numero.toString().padStart(3, '0')}</td>
                      <td className="py-1">{c.cliente}</td>
                      <td className="py-1">
                        {c.forma_pagamento || '—'}
                        {c.card_brand ? ` (${c.card_brand})` : ''}
                      </td>
                      <td className="py-1 text-right font-semibold">{formatCurrency(c.total)}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr>
                    <td colSpan={3} className="pt-2 font-bold text-gray-700">TOTAL DO PERÍODO</td>
                    <td className="pt-2 text-right font-bold text-green-700">{formatCurrency(totalPeriodo)}</td>
                  </tr>
                </tfoot>
              </table>
              <p className="text-[10px] text-gray-400 mt-4">Gerado em {new Date().toLocaleString('pt-BR')}</p>
            </div>
            <div className="bg-gray-50 p-4 border-t border-gray-200 flex gap-3 no-print">
              <button onClick={() => setRelatorioAberto(false)} className="flex-1 py-2 px-4 bg-white border border-gray-300 rounded-md text-gray-700 font-medium hover:bg-gray-50 transition-colors">Fechar</button>
              <button onClick={() => window.print()} className="flex-1 py-2 px-4 bg-blue-600 text-white rounded-md font-bold hover:bg-blue-700 transition-colors flex items-center justify-center gap-2">
                <Printer size={16} /> Imprimir Relatório
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
