import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { supabase } from '../lib/supabase'
import {
  ArrowLeft, FileText, Search, Eye, CheckCircle, XCircle, ArrowRight,
  ClipboardList, AlertTriangle, RefreshCw, Printer
} from 'lucide-react'
import { STATUS_ORCAMENTO } from '../features/orcamento/constants/orcamento'
import type { StatusOrcamento } from '../features/orcamento/types'
import { formatCurrency } from '../features/comanda/utils/format'
import PrintOrcamento from '../components/PrintOrcamento'

interface OrcamentoLista {
  id: string
  numero: string
  cliente_nome: string
  cliente_telefone: string
  cliente_email: string
  data_emissao: string
  validade: string
  forma_pagamento: string
  subtotal: number
  desconto: number
  total: number
  observacoes: string
  status: StatusOrcamento
  atendente_id: string
  created_at: string
  updated_at: string
  profiles?: { nome: string } | null
}

export default function OrcamentosLista() {
  const { session } = useAuth()
  const navigate = useNavigate()
  const [orcamentos, setOrcamentos] = useState<OrcamentoLista[]>([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState<string | null>(null)
  const [filtroStatus, setFiltroStatus] = useState<StatusOrcamento | 'todos'>('todos')
  const [busca, setBusca] = useState('')
  const [orcamentoSelecionado, setOrcamentoSelecionado] = useState<OrcamentoLista | null>(null)
  const [itensSelecionados, setItensSelecionados] = useState<any[]>([])
  const [orcamentoParaImprimir, setOrcamentoParaImprimir] = useState<{
    orcamento: OrcamentoLista
    itens: any[]
  } | null>(null)

  const fetchOrcamentos = async () => {
    setCarregando(true)
    setErro(null)
    try {
      let query = supabase
        .from('orcamentos')
        .select('*, profiles(nome)')
        .order('created_at', { ascending: false })
      if (filtroStatus !== 'todos') {
        query = query.eq('status', filtroStatus)
      }

      let { data, error } = await query

      if (error && (error as any).code === 'PGRST200') {
        console.warn('⚠️ FK profiles ausente (PGRST200). Refazendo sem join...')
        let fallbackQuery = supabase
          .from('orcamentos')
          .select('*')
          .order('created_at', { ascending: false })
        if (filtroStatus !== 'todos') {
          fallbackQuery = fallbackQuery.eq('status', filtroStatus)
        }
        const fallback = await fallbackQuery
        data = fallback.data
        error = fallback.error
      }

      if (error) {
        setErro(error.message)
        return
      }

      setOrcamentos((data as any) || [])
    } catch (err: any) {
      console.error('❌ Erro inesperado:', err)
      setErro(err.message || 'Erro desconhecido')
    } finally {
      setCarregando(false)
    }
  }

  useEffect(() => {
    if (session) {
      fetchOrcamentos()
    }
  }, [filtroStatus, session])

  const handleVerDetalhes = async (orcamento: OrcamentoLista) => {
    const { data: itens, error } = await supabase
      .from('orcamento_itens')
      .select('*')
      .eq('orcamento_id', orcamento.id)
      .order('ordem', { ascending: true })

    if (error) {
      console.error('Erro ao buscar itens:', error)
      return
    }

    setItensSelecionados(itens || [])
    setOrcamentoSelecionado(orcamento)
  }

  const handleImprimir = async (orcamento: OrcamentoLista) => {
    const { data: itens, error } = await supabase
      .from('orcamento_itens')
      .select('*')
      .eq('orcamento_id', orcamento.id)
      .order('ordem', { ascending: true })

    if (error) {
      alert('Erro ao carregar itens para impressão: ' + error.message)
      return
    }

    setOrcamentoParaImprimir({
      orcamento,
      itens: itens || [],
    })
  }

  const handleAprovar = async (id: string) => {
    if (!confirm('Aprovar este orçamento?')) return
    const { error } = await supabase
      .from('orcamentos')
      .update({ status: 'aprovado' })
      .eq('id', id)
    if (error) alert('Erro ao aprovar: ' + error.message)
    else fetchOrcamentos()
  }

  const handleCancelar = async (id: string) => {
    if (!confirm('Cancelar este orçamento?')) return
    const { error } = await supabase
      .from('orcamentos')
      .update({ status: 'cancelado' })
      .eq('id', id)
    if (error) alert('Erro ao cancelar: ' + error.message)
    else fetchOrcamentos()
  }

  const handleConverterEmComanda = (orcamento: OrcamentoLista) => {
    alert(
      `Funcionalidade de conversão em comanda será implementada.\n\n` +
      `Orçamento: ${orcamento.numero}\n` +
      `Cliente: ${orcamento.cliente_nome}\n` +
      `Total: ${formatCurrency(orcamento.total)}`
    )
  }

  const orcamentosFiltrados = orcamentos.filter(o => {
    if (!busca) return true
    const buscaLower = busca.toLowerCase()
    return (
      o.numero.toLowerCase().includes(buscaLower) ||
      o.cliente_nome.toLowerCase().includes(buscaLower)
    )
  })

  const formatarData = (data: string) => {
    if (!data) return '-'
    return new Date(data).toLocaleDateString('pt-BR')
  }

  return (
    <div className="min-h-screen bg-gray-50 p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 bg-white p-6 rounded-lg shadow-sm border border-gray-100 gap-4">
          <div className="flex items-center gap-3 flex-wrap">
            {/* Botão Voltar */}
            <button
              onClick={() => navigate('/')}
              className="flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-gray-600 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
              title="Voltar para o Dashboard"
            >
              <ArrowLeft className="w-4 h-4" />
              Voltar
            </button>
            <div>
              <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
                <ClipboardList className="text-blue-600" />
                Orçamentos Salvos
              </h1>
              <p className="text-gray-500 mt-1">
                {carregando
                  ? 'Carregando...'
                  : `${orcamentosFiltrados.length} orçamento(s) encontrado(s)` +
                    (filtroStatus !== 'todos' ? ` (filtro: ${filtroStatus})` : '')}
              </p>
            </div>
          </div>
          <div className="flex gap-3">
            <button
              onClick={fetchOrcamentos}
              className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50"
            >
              <RefreshCw className="w-4 h-4" /> Atualizar
            </button>
            <button
              onClick={() => navigate('/orcamentos')}
              className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700"
            >
              <FileText className="w-4 h-4" />
              Novo Orçamento
            </button>
          </div>
        </div>

        {/* Banner de erro (discreto, só aparece se houver erro real) */}
        {erro && (
          <div className="flex items-start gap-2 text-red-700 bg-red-50 border border-red-200 rounded-lg p-3 mb-4 text-sm">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              <strong>Erro ao carregar orçamentos:</strong> {erro}
            </div>
          </div>
        )}

        {/* Filtros */}
        <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Buscar</label>
              <div className="relative">
                <Search className="absolute left-3 top-2.5 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  value={busca}
                  onChange={e => setBusca(e.target.value)}
                  placeholder="Número ou nome do cliente..."
                  className="w-full pl-9 pr-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Status</label>
              <select
                value={filtroStatus}
                onChange={e => setFiltroStatus(e.target.value as any)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="todos">Todos os status</option>
                {STATUS_ORCAMENTO.map(s => (
                  <option key={s.value} value={s.value}>{s.label}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Lista */}
        {carregando ? (
          <div className="text-center py-12 text-gray-500 bg-white rounded-lg border border-gray-200">
            ⏳ Carregando orçamentos...
          </div>
        ) : orcamentosFiltrados.length === 0 ? (
          <div className="text-center py-12 text-gray-400 bg-white rounded-lg border border-gray-200">
            <FileText className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p className="text-lg font-medium">
              {erro ? 'Erro ao carregar orçamentos' : 'Nenhum orçamento encontrado'}
            </p>
            {!erro && (
              <p className="text-sm mt-2">
                {filtroStatus !== 'todos' ? (
                  <>Tente mudar o filtro de status ou{' '}
                    <button onClick={() => navigate('/orcamentos')} className="text-blue-600 hover:underline">
                      criar um novo
                    </button>
                  </>
                ) : (
                  <>Nenhum orçamento salvo ainda.{' '}
                    <button onClick={() => navigate('/orcamentos')} className="text-blue-600 hover:underline">
                      Criar o primeiro
                    </button>
                  </>
                )}
              </p>
            )}
          </div>
        ) : (
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-gray-100 text-gray-700 font-semibold uppercase text-xs">
                  <tr>
                    <th className="px-4 py-3">Número</th>
                    <th className="px-4 py-3">Cliente</th>
                    <th className="px-4 py-3">Data</th>
                    <th className="px-4 py-3">Validade</th>
                    <th className="px-4 py-3 text-right">Total</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-center">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {orcamentosFiltrados.map(orc => {
                    const statusInfo = STATUS_ORCAMENTO.find(s => s.value === orc.status) || STATUS_ORCAMENTO[0]
                    return (
                      <tr key={orc.id} className="hover:bg-gray-50 transition-colors">
                        <td className="px-4 py-3 font-mono font-medium text-blue-600">{orc.numero}</td>
                        <td className="px-4 py-3">
                          <div className="font-medium text-gray-900">{orc.cliente_nome}</div>
                          {orc.cliente_telefone && <div className="text-xs text-gray-500">{orc.cliente_telefone}</div>}
                        </td>
                        <td className="px-4 py-3 text-gray-600">{formatarData(orc.data_emissao)}</td>
                        <td className="px-4 py-3 text-gray-600">{formatarData(orc.validade)}</td>
                        <td className="px-4 py-3 text-right font-bold text-gray-900">{formatCurrency(orc.total)}</td>
                        <td className="px-4 py-3">
                          <span className={`px-2 py-1 text-xs font-semibold rounded-full border ${statusInfo.color}`}>
                            {statusInfo.label}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-center gap-1">
                            <button
                              onClick={() => handleVerDetalhes(orc)}
                              className="text-blue-600 hover:text-blue-800 hover:bg-blue-50 p-1.5 rounded-md transition-colors"
                              title="Ver detalhes"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleImprimir(orc)}
                              className="text-gray-700 hover:text-gray-900 hover:bg-gray-100 p-1.5 rounded-md transition-colors"
                              title="Imprimir orçamento"
                            >
                              <Printer className="w-4 h-4" />
                            </button>
                            {orc.status === 'rascunho' && (
                              <>
                                <button
                                  onClick={() => handleAprovar(orc.id)}
                                  className="text-green-600 hover:text-green-800 hover:bg-green-50 p-1.5 rounded-md transition-colors"
                                  title="Aprovar"
                                >
                                  <CheckCircle className="w-4 h-4" />
                                </button>
                                <button
                                  onClick={() => handleCancelar(orc.id)}
                                  className="text-red-600 hover:text-red-800 hover:bg-red-50 p-1.5 rounded-md transition-colors"
                                  title="Cancelar"
                                >
                                  <XCircle className="w-4 h-4" />
                                </button>
                              </>
                            )}
                            {orc.status === 'aprovado' && (
                              <button
                                onClick={() => handleConverterEmComanda(orc)}
                                className="text-purple-600 hover:text-purple-800 hover:bg-purple-50 p-1.5 rounded-md transition-colors"
                                title="Converter em Comanda"
                              >
                                <ArrowRight className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Modal de Detalhes */}
        {orcamentoSelecionado && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-lg shadow-xl w-full max-w-4xl max-h-[90vh] overflow-y-auto">
              <div className="bg-gray-50 p-4 border-b border-gray-200 flex justify-between items-center sticky top-0">
                <h3 className="font-bold text-gray-800 flex items-center gap-2">
                  <FileText className="text-blue-600" />
                  Orçamento {orcamentoSelecionado.numero}
                </h3>
                <div className="flex gap-2">
                  <button
                    onClick={() => handleImprimir(orcamentoSelecionado)}
                    className="px-3 py-1.5 bg-blue-600 text-white rounded-md text-sm font-medium hover:bg-blue-700 flex items-center gap-1"
                  >
                    <Printer size={14} /> Imprimir
                  </button>
                  <button
                    onClick={() => {
                      setOrcamentoSelecionado(null)
                      setItensSelecionados([])
                    }}
                    className="text-gray-400 hover:text-gray-600 p-1.5"
                  >
                    <XCircle size={20} />
                  </button>
                </div>
              </div>

              <div className="p-6 space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-gray-50 p-4 rounded-lg">
                  <div>
                    <p className="text-xs text-gray-500 mb-1">Cliente</p>
                    <p className="font-semibold text-gray-900">{orcamentoSelecionado.cliente_nome}</p>
                    {orcamentoSelecionado.cliente_telefone && (
                      <p className="text-sm text-gray-600">{orcamentoSelecionado.cliente_telefone}</p>
                    )}
                    {orcamentoSelecionado.cliente_email && (
                      <p className="text-sm text-gray-600">{orcamentoSelecionado.cliente_email}</p>
                    )}
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 mb-1">Datas</p>
                    <p className="text-sm text-gray-700">Emissão: {formatarData(orcamentoSelecionado.data_emissao)}</p>
                    <p className="text-sm text-gray-700">Validade: {formatarData(orcamentoSelecionado.validade)}</p>
                    <p className="text-sm text-gray-700">Pagamento: {orcamentoSelecionado.forma_pagamento}</p>
                  </div>
                </div>

                <div>
                  <h4 className="font-bold text-gray-800 mb-3 flex items-center gap-2">
                    <FileText className="w-4 h-4" />
                    Itens ({itensSelecionados.length})
                  </h4>
                  {itensSelecionados.length === 0 ? (
                    <p className="text-sm text-gray-500 py-4 text-center bg-gray-50 rounded">
                      Nenhum item neste orçamento
                    </p>
                  ) : (
                    <div className="overflow-x-auto border border-gray-200 rounded-lg">
                      <table className="w-full text-sm text-left">
                        <thead className="bg-gray-100 text-gray-700 font-semibold uppercase text-xs">
                          <tr>
                            <th className="px-3 py-2">Cód.</th>
                            <th className="px-3 py-2">Descrição</th>
                            <th className="px-3 py-2 text-center">Qtd</th>
                            <th className="px-3 py-2 text-right">Unit.</th>
                            <th className="px-3 py-2 text-right">Total</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200">
                          {itensSelecionados.map(item => (
                            <tr key={item.id} className={item.fornecedor ? 'bg-orange-50/30' : ''}>
                              <td className="px-3 py-2 font-mono text-gray-600">{item.codigo_servico}</td>
                              <td className="px-3 py-2">
                                <div className="font-medium text-gray-900">{item.descricao}</div>
                                {item.fornecedor && (
                                  <div className="text-xs text-orange-700">Fornecedor: {item.fornecedor}</div>
                                )}
                              </td>
                              <td className="px-3 py-2 text-center">{item.quantidade}</td>
                              <td className="px-3 py-2 text-right">{formatCurrency(item.valor_unitario)}</td>
                              <td className="px-3 py-2 text-right font-bold">{formatCurrency(item.valor_total)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                <div className="bg-gray-50 p-4 rounded-lg space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Subtotal:</span>
                    <span className="font-semibold">{formatCurrency(orcamentoSelecionado.subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Desconto:</span>
                    <span className="font-semibold text-red-600">- {formatCurrency(orcamentoSelecionado.desconto)}</span>
                  </div>
                  <div className="flex justify-between text-base font-bold border-t border-gray-300 pt-2">
                    <span>Total:</span>
                    <span className="text-blue-700">{formatCurrency(orcamentoSelecionado.total)}</span>
                  </div>
                </div>

                {orcamentoSelecionado.observacoes && (
                  <div>
                    <h4 className="font-bold text-gray-800 mb-2">Observações</h4>
                    <p className="text-sm text-gray-700 bg-gray-50 p-3 rounded">{orcamentoSelecionado.observacoes}</p>
                  </div>
                )}
              </div>

              <div className="bg-gray-50 p-4 border-t border-gray-200 flex justify-end gap-3 sticky bottom-0">
                <button
                  onClick={() => {
                    setOrcamentoSelecionado(null)
                    setItensSelecionados([])
                  }}
                  className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 font-medium hover:bg-gray-100"
                >
                  Fechar
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Modal de Impressão */}
        {orcamentoParaImprimir && (
          <PrintOrcamento
            orcamento={orcamentoParaImprimir.orcamento}
            itens={orcamentoParaImprimir.itens}
            onClose={() => setOrcamentoParaImprimir(null)}
          />
        )}
      </div>
    </div>
  )
}
