import { useEffect, useState, useCallback } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { supabase } from '../lib/supabase'
import { Link } from 'react-router-dom'
import {
  LogOut, FileText, Clock, Users, DollarSign, X, CheckCircle2,
  Key, Unlock, Lock, Wallet, Banknote, CreditCard, QrCode, AlertTriangle,
  Printer, Download, History, ClipboardList, Save, RotateCcw, Tag, FileSearch
} from 'lucide-react'
import PrintComanda from '../components/PrintComanda'
import PrintRelatorioCaixa from '../components/PrintRelatorioCaixa'

interface ComandaAberta {
  id: string
  numero: number
  cliente: string
  total: number
  created_at: string
  status: string
  pago_em?: string | null
  forma_pagamento?: string | null
  bandeira?: string | null
  titular_pix?: string | null
  pix_titular?: string | null
  a_faturar?: boolean | null
  cliente_faturamento?: string | null
  faturar_cliente?: string | null
  vencimento?: string | null
  data_vencimento?: string | null
  profiles: { nome: string } | null
}

interface CaixaSessao {
  id: string
  data: string
  valor_abertura: number
  valor_fechamento_informado?: number | null
  valor_fechamento_sistema?: number | null
  diferenca?: number | null
  status: 'aberto' | 'fechado'
  aberto_em: string
  fechado_em?: string | null
  operador_abertura_id: string
  operador_fechamento_id?: string | null
  observacao?: string | null
  operador_abertura?: { nome: string } | null
  operador_fechamento?: { nome: string } | null
}

interface ResumoCaixa {
  dinheiro: number
  pix: number
  credito: number
  debito: number
  totalVendas: number
  qtdComandas: number
}

interface ItemRelatorio {
  item_id: string
  comanda_id: string
  numero_comanda: number
  cliente: string
  pago_em?: string | null
  categoria: string
  servico_nome: string
  formato?: string | null
  gramatura?: string | null
  tipo_ou_cor?: string | null
  quantidade: number
  valor_unitario: number
  valor_total: number
  forma_pagamento?: string | null
  bandeira?: string | null
  codigo_servico: string
  titular_cartao: string
  titular_pix: string
  operador_nome?: string | null
  fornecedor?: string | null
  custo_fornecedor?: number | null
}

const RESUMO_INICIAL: ResumoCaixa = {
  dinheiro: 0,
  pix: 0,
  credito: 0,
  debito: 0,
  totalVendas: 0,
  qtdComandas: 0,
}

const FORMAS_PAGAMENTO = [
  'Dinheiro',
  'PIX',
  'Cartão de Crédito',
  'Cartão de Débito',
  'A Faturar',
]

const BANDEIRAS = [
  'VISA',
  'ELO',
  'MASTER',
  'AMEX',
  'HIPERCARD',
  'OUTRA',
]

export default function Dashboard() {
  const { perfil, session } = useAuth()

  // Fila do caixa
  const [comandasAbertas, setComandasAbertas] = useState<ComandaAberta[]>([])
  const [comandasRecebidas, setComandasRecebidas] = useState<ComandaAberta[]>([])
  const [abaAtiva, setAbaAtiva] = useState<'aguardando' | 'recebidas'>('aguardando')
  const [comandaSelecionada, setComandaSelecionada] = useState<ComandaAberta | null>(null)
  const [formaPagamento, setFormaPagamento] = useState('Dinheiro')
  const [bandeira, setBandeira] = useState('')
  const [titularPix, setTitularPix] = useState('')
  const [faturarCliente, setFaturarCliente] = useState('')
  const [faturarVencimento, setFaturarVencimento] = useState('')
  const [processandoPagamento, setProcessandoPagamento] = useState(false)
  const [imprimirAposPagar, setImprimirAposPagar] = useState(true)
  const [comandaParaImprimir, setComandaParaImprimir] = useState<string | null>(null)
  const [erroPagamento, setErroPagamento] = useState<string | null>(null)

  // Caixa diário
  const [caixaAtivo, setCaixaAtivo] = useState<CaixaSessao | null>(null)
  const [carregandoCaixa, setCarregandoCaixa] = useState(true)
  const [resumoCaixa, setResumoCaixa] = useState<ResumoCaixa>(RESUMO_INICIAL)
  const [faturamentoHoje, setFaturamentoHoje] = useState(0)

  // Modais de Caixa
  const [isAbrirCaixaOpen, setIsAbrirCaixaOpen] = useState(false)
  const [isFecharCaixaOpen, setIsFecharCaixaOpen] = useState(false)
  const [valorAberturaInput, setValorAberturaInput] = useState('0,00')
  const [valorFechamentoInput, setValorFechamentoInput] = useState('0,00')
  const [observacaoCaixa, setObservacaoCaixa] = useState('')
  const [erroCaixa, setErroCaixa] = useState<string | null>(null)
  const [salvandoCaixa, setSalvandoCaixa] = useState(false)

  // Relatório de itens do caixa (fechamento / edição)
  const [caixaRelatorio, setCaixaRelatorio] = useState<CaixaSessao | null>(null)
  const [itensRelatorio, setItensRelatorio] = useState<ItemRelatorio[]>([])
  const [carregandoItens, setCarregandoItens] = useState(false)
  const [salvandoRelatorio, setSalvandoRelatorio] = useState(false)

  // Impressão do relatório de caixa
  const [relatorioParaImprimir, setRelatorioParaImprimir] = useState<{
    caixa: CaixaSessao
    itens: ItemRelatorio[]
  } | null>(null)

  // Histórico de caixas fechados
  const [caixasFechados, setCaixasFechados] = useState<CaixaSessao[]>([])
  const [mostrarHistoricoCaixas, setMostrarHistoricoCaixas] = useState(false)

  const isCaixaOuGerente = perfil?.role === 'caixa' || perfil?.role === 'gerente'
  const isCartao = formaPagamento.startsWith('Cartão')
  const isPix = formaPagamento === 'PIX'
  const isAFaturar = formaPagamento === 'A Faturar'

  const formatCurrency = (val: number) =>
    (Number(val) || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

  const formatTime = (date?: string | null) => {
    if (!date) return '-'
    return new Date(date).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
  }

  const formatDate = (date?: string | null) => {
    if (!date) return '-'
    return new Date(date).toLocaleDateString('pt-BR')
  }

  const parseCurrency = (str: string) =>
    parseFloat(str.replace(/./g, '').replace(',', '.')) || 0

  // ==========================================
  // BUSCA DE DADOS
  // ==========================================
  const fetchComandasAbertas = useCallback(async () => {
    if (!isCaixaOuGerente) return
    const { data } = await supabase
      .from('comandas')
      .select('*, profiles(nome)')
      .eq('status', 'aberta')
      .order('created_at', { ascending: true })
    if (data) setComandasAbertas(data as any)
  }, [isCaixaOuGerente])

  const fetchComandasRecebidas = useCallback(async () => {
    if (!isCaixaOuGerente) return
    const hojeInicio = new Date()
    hojeInicio.setHours(0, 0, 0, 0)
    const hojeISO = hojeInicio.toISOString()
    const { data } = await supabase
      .from('comandas')
      .select('*, profiles(nome)')
      .eq('status', 'paga')
      .gte('pago_em', hojeISO)
      .order('pago_em', { ascending: false })
    if (data) {
      setComandasRecebidas(data as any)
      const total = (data as any[]).reduce((acc, c) => acc + (Number(c.total) || 0), 0)
      setFaturamentoHoje(total)
    } else {
      setComandasRecebidas([])
      setFaturamentoHoje(0)
    }
  }, [isCaixaOuGerente])

  const fetchCaixaAtivo = useCallback(async () => {
    if (!isCaixaOuGerente) {
      setCarregandoCaixa(false)
      return
    }
    setCarregandoCaixa(true)
    const { data, error } = await supabase
      .from('caixas')
      .select('*, operador_abertura:profiles!operador_abertura_id(nome)')
      .eq('status', 'aberto')
      .order('aberto_em', { ascending: false })
      .limit(1)
      .maybeSingle()
    if (error) console.error('Erro ao buscar caixa ativo:', error)
    setCaixaAtivo(data as any)
    setCarregandoCaixa(false)
  }, [isCaixaOuGerente])

  const fetchResumoCaixa = useCallback(async (caixaId: string) => {
    const { data } = await supabase
      .from('comandas')
      .select('total, forma_pagamento')
      .eq('caixa_id', caixaId)
      .eq('status', 'paga')
    if (!data) return
    const resumo = data.reduce((acc: ResumoCaixa, cmd: any) => {
      const valor = Number(cmd.total) || 0
      acc.totalVendas += valor
      acc.qtdComandas += 1
      const fp = String(cmd.forma_pagamento || '').toLowerCase()
      if (fp.includes('dinheiro')) acc.dinheiro += valor
      else if (fp.includes('pix')) acc.pix += valor
      else if (fp.includes('crédito') || fp.includes('credito') || fp.includes('créd')) acc.credito += valor
      else if (fp.includes('débito') || fp.includes('debito') || fp.includes('deb')) acc.debito += valor
      return acc
    }, { ...RESUMO_INICIAL })
    setResumoCaixa(resumo)
  }, [])

  const fetchCaixasFechados = useCallback(async () => {
    if (!isCaixaOuGerente) return
    const { data } = await supabase
      .from('caixas')
      .select(`*, operador_abertura:profiles!operador_abertura_id(nome), operador_fechamento:profiles!operador_fechamento_id(nome)`)
      .eq('status', 'fechado')
      .order('fechado_em', { ascending: false })
      .limit(30)
    if (data) setCaixasFechados(data as any)
  }, [isCaixaOuGerente])

  const getItensDoCaixa = useCallback(async (caixaId: string): Promise<ItemRelatorio[]> => {
    const { data: comandasData, error: comandasError } = await supabase
      .from('comandas')
      .select('id, numero, cliente, forma_pagamento, bandeira, titular_pix, pix_titular, pago_em, operador_id, profiles(nome)')
      .eq('caixa_id', caixaId)
      .eq('status', 'paga')
      .order('numero', { ascending: true })
    if (comandasError) throw comandasError
    if (!comandasData || comandasData.length === 0) return []
    const comandaIds = comandasData.map(c => c.id)
    const comandasMap = new Map<string, any>(comandasData.map(c => [c.id, c]))
    const { data: itensData, error: itensError } = await supabase
      .from('comanda_itens')
      .select('*')
      .in('comanda_id', comandaIds)
    if (itensError) throw itensError
    return (itensData || []).map((row: any) => {
      const cmd: any = comandasMap.get(row.comanda_id)
      return {
        item_id: row.id,
        comanda_id: row.comanda_id,
        numero_comanda: Number(cmd?.numero) || 0,
        cliente: cmd?.cliente || '',
        pago_em: cmd?.pago_em,
        categoria: row.categoria,
        servico_nome: row.servico_nome,
        formato: row.formato,
        gramatura: row.gramatura,
        tipo_ou_cor: row.tipo_ou_cor,
        quantidade: Number(row.quantidade) || 0,
        valor_unitario: Number(row.valor_unitario) || 0,
        valor_total: Number(row.valor_total) || 0,
        forma_pagamento: cmd?.forma_pagamento || '',
        bandeira: cmd?.bandeira || '',
        codigo_servico: row.codigo_servico || '',
        titular_cartao: row.titular_cartao || '',
        titular_pix: row.titular_pix || cmd?.titular_pix || cmd?.pix_titular || '',
        operador_nome: cmd?.profiles?.nome || '',
        fornecedor: row.fornecedor || '',
        custo_fornecedor: row.custo_fornecedor != null ? Number(row.custo_fornecedor) : null,
      }
    })
  }, [])

  const fetchItensDoCaixa = useCallback(async (caixaId: string) => {
    setCarregandoItens(true)
    try {
      const mapped = await getItensDoCaixa(caixaId)
      setItensRelatorio(mapped)
    } catch (err) {
      console.error('Erro ao carregar itens do caixa:', err)
      setItensRelatorio([])
    } finally {
      setCarregandoItens(false)
    }
  }, [getItensDoCaixa])

  useEffect(() => {
    fetchComandasAbertas()
    fetchComandasRecebidas()
    fetchCaixaAtivo()
    fetchCaixasFechados()
  }, [fetchComandasAbertas, fetchComandasRecebidas, fetchCaixaAtivo, fetchCaixasFechados])

  useEffect(() => {
    if (caixaAtivo?.id) {
      fetchResumoCaixa(caixaAtivo.id)
    } else {
      setResumoCaixa(RESUMO_INICIAL)
    }
  }, [caixaAtivo, fetchResumoCaixa])

  useEffect(() => {
    if (!isCaixaOuGerente) return
    const channel = supabase
      .channel('dashboard-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'comandas' }, () => {
        fetchComandasAbertas()
        fetchComandasRecebidas()
        if (caixaAtivo?.id) fetchResumoCaixa(caixaAtivo.id)
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'caixas' }, () => {
        fetchCaixaAtivo()
        fetchCaixasFechados()
      })
      .subscribe()
    return () => {
      supabase.removeChannel(channel)
    }
  }, [
    isCaixaOuGerente,
    caixaAtivo?.id,
    fetchComandasAbertas,
    fetchComandasRecebidas,
    fetchCaixaAtivo,
    fetchCaixasFechados,
    fetchResumoCaixa
  ])

  // ==========================================
  // RELATÓRIO: EDIÇÃO, CSV E IMPRESSÃO
  // ==========================================
  const handleChangeItemRelatorio = (
    itemId: string,
    campo: 'codigo_servico' | 'titular_cartao' | 'titular_pix',
    valor: string
  ) => {
    setItensRelatorio(prev => {
      const alvo = prev.find(i => i.item_id === itemId)
      if (!alvo) return prev
      return prev.map(i => {
        if (i.item_id === itemId) {
          return { ...i, [campo]: valor }
        }
        if (campo === 'titular_cartao') {
          if (i.comanda_id === alvo.comanda_id && String(i.forma_pagamento || '').toLowerCase().includes('cart')) {
            return { ...i, titular_cartao: valor }
          }
        }
        if (campo === 'titular_pix') {
          if (i.comanda_id === alvo.comanda_id && String(i.forma_pagamento || '').toLowerCase().includes('pix')) {
            return { ...i, titular_pix: valor }
          }
        }
        return i
      })
    })
  }

  const salvarItensRelatorioNoBanco = async (itens: ItemRelatorio[]) => {
    const updates = itens.map(item =>
      supabase
        .from('comanda_itens')
        .update({
          codigo_servico: item.codigo_servico.trim() || null,
          titular_cartao: item.titular_cartao.trim() || null,
          titular_pix: item.titular_pix.trim() || null,
        })
        .eq('id', item.item_id)
    )
    const results = await Promise.all(updates)
    const erro = results.find(r => r.error)?.error
    if (erro) throw erro
  }

  const exportarCSV = (itens: ItemRelatorio[], caixa: CaixaSessao) => {
    const esc = (v: any) => `"${String(v ?? '').replace(/"/g, '""')}"`
    const header = [
      'Caixa ID',
      'Data Caixa',
      'Nº Comanda',
      'Cliente',
      'Pago em',
      'Operador',
      'Categoria',
      'Serviço/Produto',
      'Código do Serviço/Produto',
      'Formato',
      'Gramatura',
      'Tipo/Cor',
      'Quantidade',
      'Valor Unitário',
      'Valor Total',
      'Forma de Pagamento',
      'Bandeira',
      'Titular do Cartão',
      'Titular PIX',
      'Fornecedor',
      'Custo Fornecedor',
    ]
    const linhas = itens.map(i => [
      esc(caixa.id),
      esc(formatDate(caixa.aberto_em)),
      esc(String(i.numero_comanda).padStart(3, '0')),
      esc(i.cliente),
      esc(i.pago_em ? new Date(i.pago_em).toLocaleString('pt-BR') : ''),
      esc(i.operador_nome || ''),
      esc(i.categoria),
      esc(i.servico_nome),
      esc(i.codigo_servico),
      esc(i.formato || ''),
      esc(i.gramatura || ''),
      esc(i.tipo_ou_cor || ''),
      esc(i.quantidade),
      esc(i.valor_unitario.toFixed(2).replace('.', ',')),
      esc(i.valor_total.toFixed(2).replace('.', ',')),
      esc(i.forma_pagamento || ''),
      esc(i.bandeira || ''),
      esc(i.titular_cartao),
      esc(i.titular_pix),
      esc(i.fornecedor || ''),
      esc(i.custo_fornecedor != null ? i.custo_fornecedor.toFixed(2).replace('.', ',') : ''),
    ].join(';'))
    const csv = '\ufeff' + [header.join(';'), ...linhas].join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `relatorio_caixa_${formatDate(caixa.aberto_em).replace(/\//g, '-')}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  const handleExportarCaixaCSV = async (cx: CaixaSessao) => {
    try {
      const itens = await getItensDoCaixa(cx.id)
      exportarCSV(itens, cx)
    } catch (err: any) {
      alert('Erro ao exportar CSV: ' + (err.message || 'erro desconhecido'))
    }
  }

  const handleImprimirCaixaDoHistorico = async (cx: CaixaSessao) => {
    try {
      const itens = await getItensDoCaixa(cx.id)
      setRelatorioParaImprimir({ caixa: cx, itens })
    } catch (err: any) {
      alert('Erro ao carregar relatório para impressão: ' + (err.message || 'erro desconhecido'))
    }
  }

  const handleAbrirRelatorioCaixa = async (caixa: CaixaSessao) => {
    setCaixaRelatorio(caixa)
    await fetchItensDoCaixa(caixa.id)
    setIsFecharCaixaOpen(true)
  }

  const handleSalvarRelatorioSemFechar = async () => {
    if (!caixaRelatorio) return
    setErroCaixa(null)
    setSalvandoRelatorio(true)
    try {
      await salvarItensRelatorioNoBanco(itensRelatorio)
      alert('Relatório salvo com sucesso!')
      setIsFecharCaixaOpen(false)
      setCaixaRelatorio(null)
    } catch (err: any) {
      setErroCaixa(err.message || 'Erro ao salvar relatório.')
    } finally {
      setSalvandoRelatorio(false)
    }
  }

  // ==========================================
  // AÇÕES DO CAIXA
  // ==========================================
  const handleAbrirCaixa = async (e: React.FormEvent) => {
    e.preventDefault()
    setErroCaixa(null)
    if (!session?.user?.id) return
    const valor = parseCurrency(valorAberturaInput)
    if (valor < 0) return setErroCaixa('Informe um valor de abertura válido.')
    setSalvandoCaixa(true)
    try {
      const { error } = await supabase.from('caixas').insert({
        operador_abertura_id: session.user.id,
        valor_abertura: valor,
        observacao: observacaoCaixa.trim() || null,
        status: 'aberto',
      })
      if (error) throw error
      setIsAbrirCaixaOpen(false)
      setValorAberturaInput('0,00')
      setObservacaoCaixa('')
      await fetchCaixaAtivo()
    } catch (err: any) {
      setErroCaixa(err.message || 'Erro ao abrir o caixa.')
    } finally {
      setSalvandoCaixa(false)
    }
  }

  const handleIniciarFechamento = async () => {
    if (!caixaAtivo) return
    setErroCaixa(null)
    setCaixaRelatorio(caixaAtivo)
    const saldoEsperado = Number(caixaAtivo.valor_abertura) + resumoCaixa.dinheiro
    setValorFechamentoInput(saldoEsperado.toFixed(2).replace('.', ','))
    setObservacaoCaixa(caixaAtivo.observacao || '')
    await fetchItensDoCaixa(caixaAtivo.id)
    setIsFecharCaixaOpen(true)
  }

  const handleFecharCaixa = async (e: React.FormEvent) => {
    e.preventDefault()
    setErroCaixa(null)
    if (!caixaRelatorio || !session?.user?.id) return
    const itemCartaoSemTitular = itensRelatorio.find(i =>
      String(i.forma_pagamento || '').toLowerCase().includes('cart') &&
      !i.titular_cartao.trim()
    )
    if (itemCartaoSemTitular) {
      setErroCaixa(
        `Preencha o Titular do Cartão para a comanda #${String(itemCartaoSemTitular.numero_comanda).padStart(3, '0')} (${itemCartaoSemTitular.servico_nome}).`
      )
      return
    }
    const itemPixSemTitular = itensRelatorio.find(i =>
      String(i.forma_pagamento || '').toLowerCase().includes('pix') &&
      !i.titular_pix.trim()
    )
    if (itemPixSemTitular) {
      setErroCaixa(
        `Preencha o Titular do PIX para a comanda #${String(itemPixSemTitular.numero_comanda).padStart(3, '0')} (${itemPixSemTitular.servico_nome}).`
      )
      return
    }
    const informado = parseCurrency(valorFechamentoInput)
    const saldoEsperadoDinheiro = Number(caixaRelatorio.valor_abertura) + resumoCaixa.dinheiro
    const diferenca = informado - saldoEsperadoDinheiro
    setSalvandoCaixa(true)
    try {
      await salvarItensRelatorioNoBanco(itensRelatorio)
      const { data: updated, error } = await supabase
        .from('caixas')
        .update({
          status: 'fechado',
          operador_fechamento_id: session.user.id,
          valor_fechamento_informado: informado,
          valor_fechamento_sistema: saldoEsperadoDinheiro,
          diferenca: diferenca,
          fechado_em: new Date().toISOString(),
          observacao: observacaoCaixa.trim() || caixaRelatorio.observacao || null,
        })
        .eq('id', caixaRelatorio.id)
        .select('id')
        .single()
      if (error) throw error
      if (!updated) throw new Error('Nenhum caixa foi atualizado. Verifique as permissões RLS.')
      setIsFecharCaixaOpen(false)
      setCaixaRelatorio(null)
      setValorFechamentoInput('0,00')
      setObservacaoCaixa('')
      await fetchCaixaAtivo()
      await fetchCaixasFechados()
    } catch (err: any) {
      setErroCaixa(err.message || 'Erro ao fechar o caixa.')
    } finally {
      setSalvandoCaixa(false)
    }
  }

  const handleLogout = async () => {
    await supabase.auth.signOut()
  }

  const handlePagarComanda = async () => {
    if (!comandaSelecionada) return
    setErroPagamento(null)
    if (!caixaAtivo) {
      alert('É necessário abrir o caixa antes de receber pagamentos.')
      setIsAbrirCaixaOpen(true)
      return
    }
    if (isCartao && !bandeira) {
      setErroPagamento('Selecione a bandeira do cartão.')
      return
    }
    if (isPix && !titularPix.trim()) {
      setErroPagamento('Informe o nome do titular/pagador do PIX.')
      return
    }
    if (isAFaturar && !faturarCliente.trim()) {
      setErroPagamento('Informe o cliente para faturamento.')
      return
    }
    setProcessandoPagamento(true)
    try {
      if (isAFaturar) {
        const { error } = await supabase
          .from('comandas')
          .update({
            a_faturar: true,
            cliente_faturamento: faturarCliente.trim(),
            faturar_cliente: faturarCliente.trim(),
            vencimento: faturarVencimento || null,
            data_vencimento: faturarVencimento || null,
          })
          .eq('id', comandaSelecionada.id)
        if (error) throw error
        setComandaSelecionada(null)
        setFormaPagamento('Dinheiro')
        setBandeira('')
        setTitularPix('')
        setFaturarCliente('')
        setFaturarVencimento('')
        await fetchComandasAbertas()
        await fetchComandasRecebidas()
        return
      }
      const payload: Record<string, any> = {
        status: 'paga',
        forma_pagamento: formaPagamento,
        bandeira: isCartao ? bandeira : null,
        titular_pix: isPix ? titularPix.trim() : null,
        pix_titular: isPix ? titularPix.trim() : null,
        caixa_id: caixaAtivo.id,
        pago_em: new Date().toISOString(),
      }
      const { error } = await supabase
        .from('comandas')
        .update(payload)
        .eq('id', comandaSelecionada.id)
      if (error) throw error
      if (imprimirAposPagar) {
        setComandaParaImprimir(comandaSelecionada.id)
      }
      setComandaSelecionada(null)
      setFormaPagamento('Dinheiro')
      setBandeira('')
      setTitularPix('')
      setFaturarCliente('')
      setFaturarVencimento('')
      await fetchResumoCaixa(caixaAtivo.id)
      await fetchComandasAbertas()
      await fetchComandasRecebidas()
    } catch (err: any) {
      setErroPagamento(err.message || 'Erro ao processar pagamento.')
    } finally {
      setProcessandoPagamento(false)
    }
  }

  const saldoEsperadoDinheiro = caixaRelatorio
    ? Number(caixaRelatorio.valor_abertura) + resumoCaixa.dinheiro
    : 0
  const valorInformadoNum = parseCurrency(valorFechamentoInput)
  const diferencaFechamento = valorInformadoNum - saldoEsperadoDinheiro

  return (
    <div className="min-h-screen bg-gray-50 p-4 md:p-8">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 bg-white p-6 rounded-lg shadow-sm border border-gray-100 gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-800">Olá, {perfil?.nome}</h1>
            <p className="text-gray-500 capitalize">Perfil: <strong className="text-blue-600">{perfil?.role}</strong></p>
          </div>
          <div className="flex items-center gap-3">
            {isCaixaOuGerente && (
              <div className={`px-3 py-1.5 rounded-full text-xs font-bold flex items-center gap-1.5 border ${
                caixaAtivo
                  ? 'bg-green-50 text-green-700 border-green-200'
                  : 'bg-red-50 text-red-700 border-red-200'
              }`}>
                {caixaAtivo ? <Unlock size={14} /> : <Lock size={14} />}
                {caixaAtivo ? `Caixa Aberto (${formatTime(caixaAtivo.aberto_em)})` : 'Caixa Fechado'}
              </div>
            )}
            <button onClick={handleLogout} className="flex items-center gap-2 text-red-600 hover:text-red-700 font-medium px-4 py-2 rounded-md hover:bg-red-50 transition-colors">
              <LogOut size={18} /> Sair
            </button>
          </div>
        </div>

        {/* Painel de Controle do Caixa Diário */}
        {isCaixaOuGerente && !carregandoCaixa && (
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 mb-8 overflow-hidden">
            <div className="bg-gray-50 px-6 py-4 border-b border-gray-200 flex flex-wrap justify-between items-center gap-4">
              <div className="flex items-center gap-3">
                <Wallet className="text-blue-600" size={24} />
                <div>
                  <h2 className="font-bold text-gray-800">Caixa Diário</h2>
                  <p className="text-xs text-gray-500">
                    {caixaAtivo
                      ? `Aberto por ${caixaAtivo.operador_abertura?.nome || 'Operador'} às ${formatTime(caixaAtivo.aberto_em)}`
                      : 'Nenhuma sessão de caixa aberta no momento.'}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    setMostrarHistoricoCaixas(!mostrarHistoricoCaixas)
                    if (!mostrarHistoricoCaixas) fetchCaixasFechados()
                  }}
                  className="bg-white border border-gray-300 hover:bg-gray-100 text-gray-700 px-3 py-2 rounded-md font-bold text-sm flex items-center gap-2 transition-colors"
                >
                  <History size={16} /> Relatórios ({caixasFechados.length})
                </button>
                {caixaAtivo ? (
                  <button
                    onClick={handleIniciarFechamento}
                    className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-md font-bold text-sm flex items-center gap-2 transition-colors shadow-sm"
                  >
                    <Lock size={16} /> Fechar Caixa
                  </button>
                ) : (
                  <button
                    onClick={() => {
                      setErroCaixa(null)
                      setValorAberturaInput('0,00')
                      setObservacaoCaixa('')
                      setIsAbrirCaixaOpen(true)
                    }}
                    className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-md font-bold text-sm flex items-center gap-2 transition-colors shadow-sm"
                  >
                    <Unlock size={16} /> Abrir Caixa
                  </button>
                )}
              </div>
            </div>
            {caixaAtivo && (
              <div className="p-6 grid grid-cols-2 md:grid-cols-6 gap-4">
                <div className="bg-gray-50 p-3 rounded-lg border border-gray-100">
                  <p className="text-xs text-gray-500 mb-1">Fundo de Troco</p>
                  <p className="font-bold text-gray-800">{formatCurrency(Number(caixaAtivo.valor_abertura))}</p>
                </div>
                <div className="bg-green-50 p-3 rounded-lg border border-green-100">
                  <p className="text-xs text-green-700 mb-1 flex items-center gap-1"><Banknote size={12} /> Dinheiro</p>
                  <p className="font-bold text-green-800">{formatCurrency(resumoCaixa.dinheiro)}</p>
                </div>
                <div className="bg-teal-50 p-3 rounded-lg border border-teal-100">
                  <p className="text-xs text-teal-700 mb-1 flex items-center gap-1"><QrCode size={12} /> PIX</p>
                  <p className="font-bold text-teal-800">{formatCurrency(resumoCaixa.pix)}</p>
                </div>
                <div className="bg-blue-50 p-3 rounded-lg border border-blue-100">
                  <p className="text-xs text-blue-700 mb-1 flex items-center gap-1"><CreditCard size={12} /> Crédito</p>
                  <p className="font-bold text-blue-800">{formatCurrency(resumoCaixa.credito)}</p>
                </div>
                <div className="bg-indigo-50 p-3 rounded-lg border border-indigo-100">
                  <p className="text-xs text-indigo-700 mb-1 flex items-center gap-1"><CreditCard size={12} /> Débito</p>
                  <p className="font-bold text-indigo-800">{formatCurrency(resumoCaixa.debito)}</p>
                </div>
                <div className="bg-gray-100 p-3 rounded-lg border border-gray-200">
                  <p className="text-xs text-gray-600 mb-1">Total Vendido ({resumoCaixa.qtdComandas})</p>
                  <p className="font-bold text-gray-900 text-lg">{formatCurrency(resumoCaixa.totalVendas)}</p>
                </div>
              </div>
            )}
            {/* Histórico de Caixas Fechados / Relatórios */}
            {mostrarHistoricoCaixas && (
              <div className="border-t border-gray-200 p-6 bg-gray-50">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-bold text-gray-800 flex items-center gap-2">
                    <ClipboardList size={18} className="text-blue-600" />
                    Relatórios de Caixas Fechados
                  </h3>
                </div>
                {caixasFechados.length === 0 ? (
                  <p className="text-sm text-gray-500">Nenhum caixa fechado ainda.</p>
                ) : (
                  <div className="overflow-x-auto bg-white rounded-lg border border-gray-200">
                    <table className="w-full text-sm text-left">
                      <thead className="bg-gray-100 text-gray-600 text-xs uppercase">
                        <tr>
                          <th className="p-3">Data</th>
                          <th className="p-3">Abertura</th>
                          <th className="p-3">Fechamento</th>
                          <th className="p-3">Operador</th>
                          <th className="p-3 text-right">Sistema</th>
                          <th className="p-3 text-right">Informado</th>
                          <th className="p-3 text-right">Diferença</th>
                          <th className="p-3 text-center">Ações</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {caixasFechados.map(cx => (
                          <tr key={cx.id} className="hover:bg-gray-50">
                            <td className="p-3 font-medium">{formatDate(cx.aberto_em)}</td>
                            <td className="p-3">{formatTime(cx.aberto_em)}</td>
                            <td className="p-3">{cx.fechado_em ? formatTime(cx.fechado_em) : '-'}</td>
                            <td className="p-3">{cx.operador_fechamento?.nome || cx.operador_abertura?.nome || '-'}</td>
                            <td className="p-3 text-right">{formatCurrency(Number(cx.valor_fechamento_sistema || 0))}</td>
                            <td className="p-3 text-right">{formatCurrency(Number(cx.valor_fechamento_informado || 0))}</td>
                            <td className={`p-3 text-right font-bold ${
                              Math.abs(Number(cx.diferenca || 0)) < 0.01 ? 'text-green-600' : 'text-red-600'
                            }`}>
                              {formatCurrency(Number(cx.diferenca || 0))}
                            </td>
                            <td className="p-3 text-center flex justify-center gap-2">
                              <button
                                onClick={() => handleAbrirRelatorioCaixa(cx)}
                                className="text-xs bg-white border border-gray-300 hover:bg-gray-100 px-2 py-1 rounded flex items-center gap-1"
                                title="Ver / Editar Relatório"
                              >
                                <FileText size={13} /> Relatório
                              </button>
                              <button
                                onClick={() => handleImprimirCaixaDoHistorico(cx)}
                                className="text-xs bg-green-600 hover:bg-green-700 text-white px-2 py-1 rounded flex items-center gap-1"
                                title="Imprimir Relatório"
                              >
                                <Printer size={13} /> Imprimir
                              </button>
                              <button
                                onClick={() => handleExportarCaixaCSV(cx)}
                                className="text-xs bg-blue-600 hover:bg-blue-700 text-white px-2 py-1 rounded flex items-center gap-1"
                                title="Exportar CSV"
                              >
                                <Download size={13} /> CSV
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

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

          {/* ====== CARD: NOVO ORÇAMENTO (todos os perfis) ====== */}
          <Link to="/orcamentos" className="bg-white p-6 rounded-lg shadow-sm hover:shadow-md transition-shadow border border-gray-100 flex flex-col items-center justify-center h-40 text-center group">
            <div className="bg-amber-100 p-3 rounded-full mb-3 group-hover:bg-amber-200 transition-colors">
              <ClipboardList size={28} className="text-amber-600" />
            </div>
            <span className="text-lg font-semibold text-gray-700">Orçamentos</span>
            <span className="text-sm text-gray-400 mt-1">Cotações para clientes</span>
          </Link>

          {/* ====== CARD: ORÇAMENTOS SALVOS (todos os perfis) ====== */}
          <Link to="/orcamentos-lista" className="bg-white p-6 rounded-lg shadow-sm hover:shadow-md transition-shadow border border-gray-100 flex flex-col items-center justify-center h-40 text-center group">
            <div className="bg-sky-100 p-3 rounded-full mb-3 group-hover:bg-sky-200 transition-colors">
              <FileSearch size={28} className="text-sky-600" />
            </div>
            <span className="text-lg font-semibold text-gray-700">Orçamentos Salvos</span>
            <span className="text-sm text-gray-400 mt-1">Aprovar, cancelar, converter</span>
          </Link>

          {perfil?.role === 'gerente' && (
            <Link to="/usuarios" className="bg-white p-6 rounded-lg shadow-sm hover:shadow-md transition-shadow border border-gray-100 flex flex-col items-center justify-center h-40 text-center group">
              <div className="bg-purple-100 p-3 rounded-full mb-3 group-hover:bg-purple-200 transition-colors">
                <Users size={28} className="text-purple-600" />
              </div>
              <span className="text-lg font-semibold text-gray-700">Gestão de Usuários</span>
              <span className="text-sm text-gray-400 mt-1">Gerenciar a equipe</span>
            </Link>
          )}
          {perfil?.role === 'gerente' && (
            <Link to="/codigos-precos" className="bg-white p-6 rounded-lg shadow-sm hover:shadow-md transition-shadow border border-gray-100 flex flex-col items-center justify-center h-40 text-center group">
              <div className="bg-orange-100 p-3 rounded-full mb-3 group-hover:bg-orange-200 transition-colors">
                <Tag size={28} className="text-orange-600" />
              </div>
              <span className="text-lg font-semibold text-gray-700">Códigos e Preços</span>
              <span className="text-sm text-gray-400 mt-1">Gerenciar tabela de preços</span>
            </Link>
          )}
          <Link to="/trocar-senha" className="bg-white p-6 rounded-lg shadow-sm hover:shadow-md transition-shadow border border-gray-100 flex flex-col items-center justify-center h-40 text-center group">
            <div className="bg-gray-100 p-3 rounded-full mb-3 group-hover:bg-gray-200 transition-colors">
              <Key size={28} className="text-gray-600" />
            </div>
            <span className="text-lg font-semibold text-gray-700">Alterar Senha</span>
            <span className="text-sm text-gray-400 mt-1">Segurança da conta</span>
          </Link>
          {isCaixaOuGerente && (
            <div className="bg-white p-6 rounded-lg shadow-sm border border-green-200 bg-green-50 flex flex-col items-center justify-center h-40 text-center">
              <div className="bg-green-200 p-3 rounded-full mb-3">
                <DollarSign size={28} className="text-green-700" />
              </div>
              <span className="text-sm text-green-700 font-medium mb-1">Faturamento de Hoje</span>
              <span className="text-2xl font-bold text-green-800">{formatCurrency(faturamentoHoje)}</span>
            </div>
          )}
        </div>

        {/* Fila do Caixa em Abas: Aguardando Pagamento | Recebidas */}
        {isCaixaOuGerente && (
          <div className="bg-white rounded-lg shadow-sm border border-gray-100 overflow-hidden">
            <div className="grid grid-cols-2 border-b border-gray-200 bg-gray-50">
              <button
                onClick={() => setAbaAtiva('aguardando')}
                className={`py-3 px-4 text-sm font-bold flex items-center justify-center gap-2 border-b-2 transition-colors ${
                  abaAtiva === 'aguardando'
                    ? 'border-orange-500 text-orange-600 bg-white'
                    : 'border-transparent text-gray-500 hover:text-gray-700'
                }`}
              >
                <Clock size={16} className="text-orange-500" />
                Aguardando Pagamento
                <span className="bg-orange-100 text-orange-800 text-xs px-2 py-0.5 rounded-full">
                  {comandasAbertas.length}
                </span>
              </button>
              <button
                onClick={() => setAbaAtiva('recebidas')}
                className={`py-3 px-4 text-sm font-bold flex items-center justify-center gap-2 border-b-2 transition-colors ${
                  abaAtiva === 'recebidas'
                    ? 'border-green-500 text-green-700 bg-white'
                    : 'border-transparent text-gray-500 hover:text-gray-700'
                }`}
              >
                <CheckCircle2 size={16} className="text-green-600" />
                Recebidas
                <span className="bg-green-100 text-green-800 text-xs px-2 py-0.5 rounded-full">
                  {comandasRecebidas.length}
                </span>
              </button>
            </div>
            {/* Conteúdo: Aguardando Pagamento */}
            {abaAtiva === 'aguardando' && (
              <div className="max-h-[420px] overflow-y-auto">
                {comandasAbertas.length === 0 ? (
                  <div className="p-8 text-center text-gray-400">
                    Nenhuma comanda em aberto no momento.
                  </div>
                ) : (
                  <ul className="divide-y divide-gray-100">
                    {comandasAbertas.map(comanda => {
                      const faturadoPara = comanda.cliente_faturamento || comanda.faturar_cliente
                      const vencimento = comanda.vencimento || comanda.data_vencimento
                      return (
                        <li key={comanda.id} className="p-4 hover:bg-gray-50 transition-colors flex justify-between items-center">
                          <div>
                            <p className="font-bold text-gray-800 flex items-center gap-2">
                              Comanda #{String(comanda.numero).padStart(3, '0')} - {comanda.cliente}
                              {comanda.a_faturar && (
                                <span className="text-[10px] uppercase bg-yellow-100 text-yellow-800 px-2 py-0.5 rounded font-bold">
                                  Faturado / A receber
                                </span>
                              )}
                            </p>
                            <p className="text-xs text-gray-500">
                              Atendente: {comanda.profiles?.nome || 'Desconhecido'} • {formatTime(comanda.created_at)}
                              {comanda.a_faturar && faturadoPara ? ` • Faturado para: ${faturadoPara}` : ''}
                              {comanda.a_faturar && vencimento ? ` • Vencimento: ${formatDate(vencimento)}` : ''}
                            </p>
                          </div>
                          <div className="text-right flex items-center gap-4">
                            <span className="font-bold text-lg text-gray-800">{formatCurrency(comanda.total)}</span>
                            <button
                              onClick={() => {
                                if (!caixaAtivo) {
                                  alert('Abra o caixa antes de receber pagamentos.')
                                  setIsAbrirCaixaOpen(true)
                                  return
                                }
                                setErroPagamento(null)
                                setFormaPagamento('Dinheiro')
                                setBandeira('')
                                setTitularPix(comanda.titular_pix || comanda.pix_titular || '')
                                setFaturarCliente(comanda.cliente_faturamento || comanda.faturar_cliente || '')
                                setFaturarVencimento(comanda.vencimento || comanda.data_vencimento || '')
                                setComandaSelecionada(comanda)
                              }}
                              className={`px-3 py-1.5 rounded-md text-sm font-bold transition-colors flex items-center gap-1 shadow-sm ${
                                caixaAtivo
                                  ? 'bg-green-100 text-green-700 hover:bg-green-200'
                                  : 'bg-gray-200 text-gray-500 cursor-not-allowed'
                              }`}
                            >
                              <DollarSign size={14} /> Receber
                            </button>
                          </div>
                        </li>
                      )
                    })}
                  </ul>
                )}
              </div>
            )}
            {/* Conteúdo: Recebidas */}
            {abaAtiva === 'recebidas' && (
              <div className="max-h-[420px] overflow-y-auto">
                {comandasRecebidas.length === 0 ? (
                  <div className="p-8 text-center text-gray-400">
                    Nenhuma comanda recebida hoje ainda.
                  </div>
                ) : (
                  <ul className="divide-y divide-gray-100">
                    {comandasRecebidas.map(comanda => (
                      <li key={comanda.id} className="p-4 hover:bg-gray-50 transition-colors flex justify-between items-center">
                        <div>
                          <p className="font-bold text-gray-800 flex items-center gap-2">
                            Comanda #{String(comanda.numero).padStart(3, '0')} - {comanda.cliente}
                            {comanda.a_faturar && (
                              <span className="text-[10px] uppercase bg-yellow-100 text-yellow-800 px-2 py-0.5 rounded font-bold">
                                Faturado
                              </span>
                            )}
                          </p>
                          <p className="text-xs text-gray-500">
                            Pago às {formatTime(comanda.pago_em)} • {comanda.forma_pagamento || 'Forma não informada'}
                            {comanda.bandeira ? ` (${comanda.bandeira})` : ''}
                            {(comanda.titular_pix || comanda.pix_titular) ? ` • Titular PIX: ${comanda.titular_pix || comanda.pix_titular}` : ''}
                            {comanda.profiles?.nome ? ` • Op: ${comanda.profiles.nome}` : ''}
                          </p>
                        </div>
                        <div className="text-right flex items-center gap-4">
                          <span className="font-bold text-lg text-green-700">{formatCurrency(comanda.total)}</span>
                          <button
                            onClick={() => setComandaParaImprimir(comanda.id)}
                            className="px-3 py-1.5 rounded-md text-sm font-bold bg-white border border-gray-300 text-gray-700 hover:bg-gray-100 transition-colors flex items-center gap-1 shadow-sm"
                            title="Reimprimir cupom"
                          >
                            <RotateCcw size={14} /> Reimprimir
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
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
                Finalizar Pagamento
              </h3>
              <button onClick={() => setComandaSelecionada(null)} className="text-gray-400 hover:text-gray-600">
                <X size={20} />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div className="text-center pb-4 border-b border-gray-100">
                <p className="text-sm text-gray-500 mb-1">Cliente: <strong className="text-gray-800">{comandaSelecionada.cliente}</strong></p>
                <p className="text-3xl font-bold text-green-600">{formatCurrency(comandaSelecionada.total)}</p>
              </div>
              {comandaSelecionada.a_faturar && (
                <div className="bg-yellow-50 border border-yellow-200 text-yellow-800 p-3 rounded text-xs">
                  Comanda já faturada para <strong>{comandaSelecionada.cliente_faturamento || comandaSelecionada.faturar_cliente || comandaSelecionada.cliente}</strong>. Receba o pagamento normalmente abaixo (ou selecione "A Faturar" novamente para atualizar cliente e vencimento).
                </div>
              )}
              {erroPagamento && (
                <div className="bg-red-100 text-red-700 p-2 rounded text-xs text-center font-medium">
                  {erroPagamento}
                </div>
              )}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Forma de Pagamento</label>
                <select
                  value={formaPagamento}
                  onChange={(e) => {
                    setFormaPagamento(e.target.value)
                    if (!e.target.value.startsWith('Cartão')) setBandeira('')
                    if (e.target.value !== 'PIX') setTitularPix('')
                  }}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                >
                  {FORMAS_PAGAMENTO.map(fp => (
                    <option key={fp} value={fp}>{fp}</option>
                  ))}
                </select>
              </div>
              {isCartao && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Bandeira</label>
                  <select
                    value={bandeira}
                    onChange={(e) => setBandeira(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                  >
                    <option value="">Selecione...</option>
                    {BANDEIRAS.map(b => (
                      <option key={b} value={b}>{b}</option>
                    ))}
                  </select>
                </div>
              )}
              {isPix && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Nome do Titular (Pagador PIX) *</label>
                  <input
                    type="text"
                    value={titularPix}
                    onChange={(e) => setTitularPix(e.target.value)}
                    placeholder="Nome de quem enviou o PIX"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
              )}
              {isAFaturar && (
                <div className="space-y-3 bg-yellow-50 p-3 rounded border border-yellow-200">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Cliente para Faturamento *</label>
                    <input
                      type="text"
                      value={faturarCliente}
                      onChange={(e) => setFaturarCliente(e.target.value)}
                      placeholder="Nome do cliente/empresa"
                      className="w-full px-3 py-2 border border-gray-300 rounded-md"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Vencimento</label>
                    <input
                      type="date"
                      value={faturarVencimento}
                      onChange={(e) => setFaturarVencimento(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md"
                    />
                  </div>
                </div>
              )}
              <div className="flex items-center gap-2 bg-gray-50 p-3 rounded">
                <input
                  type="checkbox"
                  id="printCheck"
                  checked={imprimirAposPagar}
                  onChange={(e) => setImprimirAposPagar(e.target.checked)}
                  className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
                />
                <label htmlFor="printCheck" className="text-sm font-medium text-gray-700 cursor-pointer flex items-center gap-1">
                  <Printer size={14} /> Imprimir cupom após confirmar
                </label>
              </div>
            </div>
            <div className="bg-gray-50 p-4 border-t border-gray-200 flex gap-3">
              <button
                onClick={() => setComandaSelecionada(null)}
                className="flex-1 py-2 px-4 bg-white border border-gray-300 rounded-md text-gray-700 font-medium hover:bg-gray-50 transition-colors"
              >
                Cancelar
              </button>
              <button
                onClick={handlePagarComanda}
                disabled={processandoPagamento}
                className="flex-1 py-2 px-4 bg-green-600 text-white rounded-md font-bold hover:bg-green-700 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {processandoPagamento ? 'Processando...' : 'Confirmar Recebimento'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL ABRIR CAIXA */}
      {isAbrirCaixaOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-md overflow-hidden">
            <div className="bg-gray-50 p-4 border-b border-gray-200 flex justify-between items-center">
              <h3 className="font-bold text-gray-800 flex items-center gap-2">
                <Unlock className="text-green-600" size={20} /> Abrir Caixa
              </h3>
              <button onClick={() => setIsAbrirCaixaOpen(false)} className="text-gray-400 hover:text-gray-600">
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleAbrirCaixa} className="p-6 space-y-4">
              {erroCaixa && <div className="bg-red-100 text-red-700 p-3 rounded text-sm text-center font-medium">{erroCaixa}</div>}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Fundo de Troco Inicial (R$)</label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={valorAberturaInput}
                  onChange={e => setValorAberturaInput(e.target.value.replace(/[^0-9,]/g, ''))}
                  onBlur={() => {
                    const val = parseCurrency(valorAberturaInput)
                    setValorAberturaInput(val.toFixed(2).replace('.', ','))
                  }}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500 text-lg font-bold text-center"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Observação (Opcional)</label>
                <input
                  type="text"
                  value={observacaoCaixa}
                  onChange={e => setObservacaoCaixa(e.target.value)}
                  placeholder="Ex: Troco inicial da gaveta"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                />
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setIsAbrirCaixaOpen(false)} className="flex-1 py-2 border rounded-md text-gray-700 hover:bg-gray-50">
                  Cancelar
                </button>
                <button type="submit" disabled={salvandoCaixa} className="flex-1 py-2 bg-green-600 text-white rounded-md font-bold hover:bg-green-700 disabled:opacity-50">
                  {salvandoCaixa ? 'Abrindo...' : 'Confirmar Abertura'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL FECHAR CAIXA / RELATÓRIO DE ITENS */}
      {isFecharCaixaOpen && caixaRelatorio && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-5xl overflow-hidden my-8 flex flex-col max-h-[92vh]">
            <div className="bg-gray-50 p-4 border-b border-gray-200 flex justify-between items-center shrink-0">
              <h3 className="font-bold text-gray-800 flex items-center gap-2">
                {caixaRelatorio.status === 'aberto' ? (
                  <><Lock className="text-red-600" size={20} /> Fechamento de Caixa & Relatório de Itens</>
                ) : (
                  <><ClipboardList className="text-blue-600" size={20} /> Relatório do Caixa #{formatDate(caixaRelatorio.aberto_em)}</>
                )}
              </h3>
              <button
                onClick={() => {
                  setIsFecharCaixaOpen(false)
                  setCaixaRelatorio(null)
                }}
                className="text-gray-400 hover:text-gray-600"
              >
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleFecharCaixa} className="flex-1 overflow-y-auto p-6 space-y-6">
              {erroCaixa && (
                <div className="bg-red-100 text-red-700 p-3 rounded text-sm text-center font-medium">
                  {erroCaixa}
                </div>
              )}
              {caixaRelatorio.status === 'aberto' && (
                <div className="bg-gray-50 p-4 rounded-lg border border-gray-200 space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Fundo de troco (abertura):</span>
                    <span className="font-semibold">{formatCurrency(Number(caixaRelatorio.valor_abertura))}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Vendas em Dinheiro:</span>
                    <span className="font-semibold">{formatCurrency(resumoCaixa.dinheiro)}</span>
                  </div>
                  <div className="flex justify-between border-t border-gray-200 pt-2 text-base font-bold">
                    <span>Dinheiro esperado na gaveta:</span>
                    <span className="text-green-700">{formatCurrency(saldoEsperadoDinheiro)}</span>
                  </div>
                  <div className="flex justify-between text-xs text-gray-500 pt-2 border-t border-gray-200">
                    <span>PIX: {formatCurrency(resumoCaixa.pix)}</span>
                    <span>Crédito: {formatCurrency(resumoCaixa.credito)}</span>
                    <span>Débito: {formatCurrency(resumoCaixa.debito)}</span>
                  </div>
                </div>
              )}
              <div>
                <div className="flex flex-wrap justify-between items-center gap-2 mb-2">
                  <h4 className="font-bold text-gray-800 text-sm">
                    Itens Vendidos no Caixa ({itensRelatorio.length})
                  </h4>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setRelatorioParaImprimir({ caixa: caixaRelatorio, itens: itensRelatorio })}
                      className="text-xs bg-green-600 hover:bg-green-700 text-white px-3 py-1.5 rounded flex items-center gap-1 font-bold"
                    >
                      <Printer size={14} /> Imprimir Relatório
                    </button>
                    <button
                      type="button"
                      onClick={() => exportarCSV(itensRelatorio, caixaRelatorio)}
                      className="text-xs bg-blue-600 hover:bg-blue-700 text-white px-3 py-1.5 rounded flex items-center gap-1 font-bold"
                    >
                      <Download size={14} /> Exportar CSV
                    </button>
                  </div>
                </div>
                {carregandoItens ? (
                  <p className="text-sm text-gray-500 py-4 text-center">Carregando itens...</p>
                ) : itensRelatorio.length === 0 ? (
                  <p className="text-sm text-gray-500 py-4 text-center bg-gray-50 rounded border border-dashed">
                    Nenhum item pago neste caixa.
                  </p>
                ) : (
                  <div className="overflow-x-auto border border-gray-200 rounded-lg">
                    <table className="w-full text-xs text-left">
                      <thead className="bg-gray-100 text-gray-600 uppercase">
                        <tr>
                          <th className="p-2">Comanda</th>
                          <th className="p-2">Serviço/Produto</th>
                          <th className="p-2">Pagamento</th>
                          <th className="p-2 w-36">Código Serviço/Produto *</th>
                          <th className="p-2 w-44">Titular (Cartão / PIX) *</th>
                          <th className="p-2 text-right">Total</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {itensRelatorio.map(item => {
                          const fpLower = String(item.forma_pagamento || '').toLowerCase()
                          const isCartaoItem = fpLower.includes('cart')
                          const isPixItem = fpLower.includes('pix')
                          const titularValue = isCartaoItem
                            ? item.titular_cartao
                            : isPixItem
                              ? item.titular_pix
                              : ''
                          return (
                            <tr key={item.item_id} className={`hover:bg-gray-50 ${item.fornecedor ? 'bg-orange-50/40' : ''}`}>
                              <td className="p-2 font-medium">
                                #{String(item.numero_comanda).padStart(3, '0')}
                                <div className="text-[11px] text-gray-500">{item.cliente}</div>
                              </td>
                              <td className="p-2">
                                <span className="font-bold">{item.servico_nome}</span>
                                {item.fornecedor && (
                                  <div className="text-[11px] text-orange-700 font-medium mt-0.5">
                                    Fornecedor: {item.fornecedor}
                                    {item.custo_fornecedor != null && (
                                      <span className="text-gray-500 font-normal">
                                        {' '}• Custo: {formatCurrency(item.custo_fornecedor)}
                                        {' '}• Margem: {formatCurrency(item.valor_total - item.custo_fornecedor)}
                                      </span>
                                    )}
                                  </div>
                                )}
                                <div className="text-[11px] text-gray-500">
                                  {[item.formato, item.gramatura, item.tipo_ou_cor].filter(Boolean).join(' • ')}
                                </div>
                                <div className="text-[11px] text-gray-500">Qtd: {item.quantidade} • Unit: {formatCurrency(item.valor_unitario)}</div>
                              </td>
                              <td className="p-2">
                                <span className="font-medium">{item.forma_pagamento || '-'}</span>
                                {item.bandeira && <div className="text-[11px] text-gray-500">{item.bandeira}</div>}
                              </td>
                              <td className="p-2">
                                <input
                                  type="text"
                                  value={item.codigo_servico}
                                  onChange={e => handleChangeItemRelatorio(item.item_id, 'codigo_servico', e.target.value)}
                                  placeholder="Ex: 001"
                                  className="w-full px-2 py-1 border border-gray-300 rounded text-xs focus:ring-blue-500 focus:border-blue-500"
                                />
                              </td>
                              <td className="p-2">
                                <input
                                  type="text"
                                  value={titularValue}
                                  onChange={e => handleChangeItemRelatorio(
                                    item.item_id,
                                    isCartaoItem ? 'titular_cartao' : 'titular_pix',
                                    e.target.value
                                  )}
                                  disabled={!isCartaoItem && !isPixItem}
                                  placeholder={
                                    isCartaoItem
                                      ? 'Nome no cartão'
                                      : isPixItem
                                        ? 'Nome no PIX'
                                        : 'N/A'
                                  }
                                  className={`w-full px-2 py-1 border rounded text-xs ${
                                    (isCartaoItem || isPixItem)
                                      ? 'border-gray-300 focus:ring-blue-500 focus:border-blue-500'
                                      : 'bg-gray-100 text-gray-400 border-gray-200 cursor-not-allowed'
                                  }`}
                                />
                              </td>
                              <td className="p-2 text-right font-bold">{formatCurrency(item.valor_total)}</td>
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
                <p className="text-[11px] text-gray-500 mt-1">
                  * Titular é obrigatório para pagamentos em Crédito/Débito (titular do cartão) e PIX (titular/pagador do PIX).
                </p>
              </div>
              {caixaRelatorio.status === 'aberto' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-gray-200">
                  <div className="space-y-3">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Dinheiro Contado na Gaveta (R$)</label>
                      <input
                        type="text"
                        inputMode="decimal"
                        value={valorFechamentoInput}
                        onChange={e => setValorFechamentoInput(e.target.value.replace(/[^0-9,]/g, ''))}
                        onBlur={() => {
                          const val = parseCurrency(valorFechamentoInput)
                          setValorFechamentoInput(val.toFixed(2).replace('.', ','))
                        }}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500 text-lg font-bold text-center"
                      />
                    </div>
                    <div className={`p-3 rounded-md text-sm font-bold flex justify-between items-center ${
                      Math.abs(diferencaFechamento) < 0.01
                        ? 'bg-green-50 text-green-700 border border-green-200'
                        : diferencaFechamento > 0
                          ? 'bg-blue-50 text-blue-700 border border-blue-200'
                          : 'bg-red-50 text-red-700 border border-red-200'
                    }`}>
                      <span className="flex items-center gap-1">
                        {Math.abs(diferencaFechamento) >= 0.01 && <AlertTriangle size={16} />}
                        Diferença:
                      </span>
                      <span>{formatCurrency(diferencaFechamento)}</span>
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Observação do Fechamento</label>
                    <textarea
                      rows={4}
                      value={observacaoCaixa}
                      onChange={e => setObservacaoCaixa(e.target.value)}
                      placeholder="Ex: Sangria, falta de troco..."
                      className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                    />
                  </div>
                </div>
              )}
            </form>
            <div className="bg-gray-50 p-4 border-t border-gray-200 flex justify-end gap-3 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setIsFecharCaixaOpen(false)
                  setCaixaRelatorio(null)
                }}
                className="py-2 px-4 border border-gray-300 rounded-md text-gray-700 font-medium hover:bg-gray-100"
              >
                Fechar
              </button>
              {caixaRelatorio.status === 'aberto' ? (
                <button
                  type="button"
                  onClick={handleFecharCaixa}
                  disabled={salvandoCaixa}
                  className="py-2 px-6 bg-red-600 text-white rounded-md font-bold hover:bg-red-700 disabled:opacity-50 flex items-center gap-2"
                >
                  <Lock size={16} />
                  {salvandoCaixa ? 'Fechando...' : 'Salvar Relatório e Fechar Caixa'}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleSalvarRelatorioSemFechar}
                  disabled={salvandoRelatorio}
                  className="py-2 px-6 bg-blue-600 text-white rounded-md font-bold hover:bg-blue-700 disabled:opacity-50 flex items-center gap-2"
                >
                  <Save size={16} />
                  {salvandoRelatorio ? 'Salvando...' : 'Salvar Alterações do Relatório'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* IMPRESSÃO DE COMANDA */}
      {comandaParaImprimir && (
        <PrintComanda
          comandaId={comandaParaImprimir}
          onClose={() => setComandaParaImprimir(null)}
        />
      )}

      {/* IMPRESSÃO DE RELATÓRIO DE CAIXA */}
      {relatorioParaImprimir && (
        <PrintRelatorioCaixa
          caixa={relatorioParaImprimir.caixa}
          itens={relatorioParaImprimir.itens}
          onClose={() => setRelatorioParaImprimir(null)}
        />
      )}
    </div>
  )
}
