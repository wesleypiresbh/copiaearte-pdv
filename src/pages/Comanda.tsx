import { useState, useCallback, useRef, useEffect } from 'react'
import type { KeyboardEvent, RefObject } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowLeft, Plus, Trash2, Save, Hash, Search } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { supabase } from '../lib/supabase'

// ==========================================
// TIPOS
// ==========================================
type Categoria = 'impressao' | 'plotagem' | 'acabamento' | 'digital' | 'papelaria'
type CategoriaItem = Categoria | 'codigo'

interface ServicoConfig {
  nome: string
  formatos: string[]
  gramaturas: string[]
  opcoes: string[]
}

interface CodigoProduto {
  codigo: number
  descricao: string
  preco_base: number
}

interface ItemCarrinho {
  id: string
  categoria: CategoriaItem
  nome: string
  formato: string
  gramatura: string
  tipoCor: string
  quantidade: number
  unitario: number
  total: number
  codigo_servico?: string
}

interface ItemPapelariaPersonalizado {
  id: string
  descricao: string
  quantidade: string
  unitario: string
}

type OnAddFn = (
  categoria: Categoria,
  servicoNome: string,
  formato: string,
  gramatura: string,
  tipoCor: string,
  qtdStr: string,
  valorStr: string
) => void

type OnKeyDownFn = (e: KeyboardEvent<HTMLElement>) => void
type PrecosMap = Record<string, number>

// ==========================================
// CONFIG
// ==========================================
const ACABAMENTO_FORMATO_OPCOES: Record<string, string[]> = {
  'Corte': ['Grafhtec', 'Manual'],
  'Banner': ['Bastão', 'Canaleta', 'Ilhós'],
  'Encadernação': ['Espiral', 'Capa Dura', 'Wire-O', 'Caneco'],
  'Plastificação': ['Fosca', 'Brilhante'],
}

const ACABAMENTO_TIPO_INPUT_LIVRE = ['Corte', 'Banner']
const SERVICOS_DESCRICAO_UNICA = ['Serviço Externo']

const servicosConfig: Record<Categoria, ServicoConfig[]> = {
  impressao: [
    { nome: 'Cópia',             formatos: ['A4 Frente', 'A4 Frente Verso', 'A3 Frente', 'A3 Frente Verso'], gramaturas: ['75gr', '90gr', '120gr', 'Personalizado'], opcoes: ['P&B', 'Cor'] },
    { nome: 'Impressão AP',      formatos: ['A4 Frente', 'A4 Frente Verso', 'A3 Frente', 'A3 Frente Verso'], gramaturas: ['75gr', '90gr', '120gr', 'Personalizado'], opcoes: ['P&B', 'Cor'] },
    { nome: 'Impres. Couchê',    formatos: ['A4 Frente', 'A4 Frente Verso', 'A3 Frente', 'A3 Frente Verso'], gramaturas: ['90gr', '115gr', '150gr', 'Personalizado'], opcoes: ['P&B', 'Cor'] },
    { nome: 'Impressão Vinil',   formatos: ['A4', 'A3', 'Personalizado'],                                      gramaturas: ['75gr', '90gr', 'Personalizado'],           opcoes: ['P&B', 'Cor'] },
    { nome: 'Impressão Adesivo', formatos: ['A4', 'A3', 'Personalizado'],                                      gramaturas: ['75gr', '90gr', 'Personalizado'],           opcoes: ['P&B', 'Cor'] },
  ],
  plotagem: [
    { nome: 'Plotagem AP',    formatos: ['A0', 'A1', 'A2', 'A3', 'Personalizado'], gramaturas: [], opcoes: ['P&B', 'Cor'] },
    { nome: 'Plotagem Gloss', formatos: ['A0', 'A1', 'A2', 'A3', 'Personalizado'], gramaturas: [], opcoes: ['P&B', 'Cor'] },
    { nome: 'Banner Lona',    formatos: ['90x200cm', '100x200cm', 'Personalizado'], gramaturas: [], opcoes: ['P&B', 'Cor'] },
  ],
  acabamento: [
    { nome: 'Encadernação',    formatos: [], gramaturas: [], opcoes: ['Tipo 01', 'Tipo 02', 'Tipo 03', 'Tipo 04'] },
    { nome: 'Plastificação',   formatos: [], gramaturas: [], opcoes: ['Tipo 01', 'Tipo 02', 'Tipo 03', 'Tipo 04'] },
    { nome: 'Corte',           formatos: [], gramaturas: [], opcoes: [] },
    { nome: 'Banner',          formatos: [], gramaturas: [], opcoes: [] },
    { nome: 'Serviço Externo', formatos: [], gramaturas: [], opcoes: [] },
  ],
  digital: [
    { nome: 'Scanner', formatos: ['A4', 'A3', 'Livro', 'Documento'], gramaturas: [], opcoes: ['P&B', 'Cor', 'Escala de Cinza'] },
  ],
  papelaria: [
    { nome: 'Caneta Bic trad. Preta',    formatos: [], gramaturas: [], opcoes: [] },
    { nome: 'Caneta Bic trad. Azul',     formatos: [], gramaturas: [], opcoes: [] },
    { nome: 'Caneta Bic trad. Vermelha', formatos: [], gramaturas: [], opcoes: [] },
  ],
}

// Fallback de preços (usado se a tabela servicos_precos ainda não existir)
const precosExemplo: Record<string, number> = {
  'Cópia': 1.00,
  'Impressão AP': 1.80,
  'Impres. Couchê': 0.80,
  'Impressão Vinil': 2.50,
  'Impressão Adesivo': 3.00,
  'Plotagem AP': 25.00,
  'Plotagem Gloss': 30.00,
  'Banner Lona': 120.00,
  'Encadernação': 15.00,
  'Plastificação': 8.00,
  'Corte': 3.00,
  'Banner': 5.00,
  'Serviço Externo': 0.00,
  'Scanner': 3.00,
  'Caneta Bic trad. Preta': 2.00,
  'Caneta Bic trad. Azul': 2.00,
  'Caneta Bic trad. Vermelha': 2.00,
}

// ==========================================
// HOOK + UTILITÁRIO
// ==========================================
function useEnterToNext() {
  const handleKeyDown = useCallback((e: KeyboardEvent<HTMLElement>) => {
    if (e.key !== 'Enter') return
    if (e.currentTarget.tagName === 'BUTTON') return

    e.preventDefault()
    const table = (e.currentTarget as HTMLElement).closest('table')
    if (!table) return

    const focusable = Array.from(
      table.querySelectorAll<HTMLElement>(
        'input:not([disabled]), select:not([disabled]), button:not([disabled])'
      )
    )
    const idx = focusable.indexOf(e.currentTarget as HTMLElement)
    const next = focusable[idx + 1]
    if (next) {
      next.focus()
      if (next instanceof HTMLInputElement && next.type !== 'number') {
        next.select()
      }
    }
  }, [])

  return handleKeyDown
}

const formatCurrency = (value: number) =>
  value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

// ==========================================
// COMPONENTE PRINCIPAL
// ==========================================
export default function Comanda() {
  const { perfil, session } = useAuth()
  const navigate = useNavigate()
  const enterToNext = useEnterToNext()
  const tableRef = useRef<HTMLTableElement>(null)

  const codigoInputRef = useRef<HTMLInputElement>(null)
  const descricaoInputRef = useRef<HTMLInputElement>(null)
  const quantidadeInputRef = useRef<HTMLInputElement>(null)
  const valorUnitInputRef = useRef<HTMLInputElement>(null)

  const [activeTab, setActiveTab] = useState<Categoria>('impressao')
  const [carrinho, setCarrinho] = useState<ItemCarrinho[]>([])
  const [cliente, setCliente] = useState('')
  const [salvando, setSalvando] = useState(false)
  const [itensPersonalizados, setItensPersonalizados] = useState<ItemPapelariaPersonalizado[]>([])

  const [precos, setPrecos] = useState<PrecosMap>(precosExemplo)
  const [precosLoaded, setPrecosLoaded] = useState(false)

  const [codigosProdutos, setCodigosProdutos] = useState<CodigoProduto[]>([])
  const [codigoInput, setCodigoInput] = useState('')
  const [codigoEncontrado, setCodigoEncontrado] = useState<CodigoProduto | null>(null)
  const [codigoNaoEncontrado, setCodigoNaoEncontrado] = useState(false)
  const [codigoDescricao, setCodigoDescricao] = useState('')
  const [codigoQuantidade, setCodigoQuantidade] = useState('1')
  const [codigoValorUnit, setCodigoValorUnit] = useState('0,00')

  // Carrega preços dos serviços fixos do banco (fallback: precosExemplo)
  useEffect(() => {
    let mounted = true
    ;(async () => {
      try {
        const { data, error } = await supabase
          .from('servicos_precos')
          .select('nome, preco')
        if (!error && data && mounted) {
          setPrecos(prev => {
            const merged: PrecosMap = { ...prev }
            for (const row of data as Array<{ nome: string; preco: number }>) {
              merged[row.nome] = Number(row.preco)
            }
            return merged
          })
        }
      } catch {
        // mantém fallback
      } finally {
        if (mounted) setPrecosLoaded(true)
      }
    })()
    return () => { mounted = false }
  }, [])

  useEffect(() => {
    async function fetchCodigos() {
      const { data } = await supabase
        .from('codigos_produtos')
        .select('codigo, descricao, preco_base')
        .eq('ativo', true)
        .order('codigo', { ascending: true })
      if (data) setCodigosProdutos(data as CodigoProduto[])
    }
    fetchCodigos()
  }, [])

  // ---------- Carrinho ----------
  const handleAddItem: OnAddFn = (categoria, servicoNome, formato, gramatura, tipoCor, qtdStr, valorStr) => {
    const qtd = parseInt(qtdStr) || 0
    const valorUnit = parseFloat(valorStr.replace(',', '.')) || 0
    if (qtd <= 0 || valorUnit < 0) return

    const novoItem: ItemCarrinho = {
      id: Math.random().toString(36).substring(2, 9),
      categoria,
      nome: servicoNome || 'Papelaria',
      formato,
      gramatura,
      tipoCor,
      quantidade: qtd,
      unitario: valorUnit,
      total: qtd * valorUnit,
    }
    setCarrinho(prev => [...prev, novoItem])
  }

  const handleRemoveItem = (id: string) => {
    setCarrinho(prev => prev.filter(item => item.id !== id))
  }

  // ---------- Papelaria personalizada ----------
  const handleAddPersonalizado = () => {
    const novoItem: ItemPapelariaPersonalizado = {
      id: Math.random().toString(36).substring(2, 9),
      descricao: '',
      quantidade: '1',
      unitario: '0,00',
    }
    setItensPersonalizados(prev => [...prev, novoItem])

    setTimeout(() => {
      if (!tableRef.current) return
      const inputs = Array.from(
        tableRef.current.querySelectorAll<HTMLElement>('input:not([disabled])')
      )
      const last = inputs[inputs.length - 1]
      last?.focus()
    }, 50)
  }

  const handleUpdatePersonalizado = (id: string, campo: keyof ItemPapelariaPersonalizado, valor: string) => {
    setItensPersonalizados(prev =>
      prev.map(item => item.id === id ? { ...item, [campo]: valor } : item)
    )
  }

  const handleAddPersonalizadoToCarrinho = (item: ItemPapelariaPersonalizado) => {
    const qtd = parseInt(item.quantidade) || 0
    const valorUnit = parseFloat(item.unitario.replace(',', '.')) || 0
    if (!item.descricao.trim() || qtd <= 0 || valorUnit <= 0) return

    const novoItem: ItemCarrinho = {
      id: Math.random().toString(36).substring(2, 9),
      categoria: 'papelaria',
      nome: item.descricao,
      formato: '',
      gramatura: '',
      tipoCor: '',
      quantidade: qtd,
      unitario: valorUnit,
      total: qtd * valorUnit,
    }
    setCarrinho(prev => [...prev, novoItem])
    setItensPersonalizados(prev => prev.filter(i => i.id !== item.id))
  }

  const handleRemovePersonalizado = (id: string) => {
    setItensPersonalizados(prev => prev.filter(i => i.id !== id))
  }

  // ---------- Código do produto ----------
  const handleBuscarCodigo = async () => {
    const codNum = parseInt(codigoInput, 10)
    if (!codNum) {
      setCodigoNaoEncontrado(true)
      setCodigoEncontrado(null)
      codigoInputRef.current?.focus()
      return
    }

    let encontrado = codigosProdutos.find(c => Number(c.codigo) === codNum)
    if (!encontrado) {
      const { data } = await supabase
        .from('codigos_produtos')
        .select('codigo, descricao, preco_base')
        .eq('codigo', codNum)
        .order('codigo', { ascending: true })
        .limit(1)
      if (data && data.length > 0) encontrado = data[0] as CodigoProduto
    }

    if (encontrado) {
      setCodigoEncontrado(encontrado)
      setCodigoNaoEncontrado(false)
      setCodigoDescricao(encontrado.descricao)
      setCodigoValorUnit(Number(encontrado.preco_base || 0).toFixed(2).replace('.', ','))
      setCodigoQuantidade('1')

      setTimeout(() => {
        descricaoInputRef.current?.focus()
        descricaoInputRef.current?.select()
      }, 50)
    } else {
      setCodigoEncontrado(null)
      setCodigoNaoEncontrado(true)
      codigoInputRef.current?.focus()
    }
  }

  const handleAdicionarPorCodigo = () => {
    if (!codigoEncontrado) return
    const qtd = parseInt(codigoQuantidade) || 0
    const valorUnit = parseFloat(codigoValorUnit.replace(',', '.')) || 0
    if (qtd <= 0) {
      quantidadeInputRef.current?.focus()
      return alert('Informe uma quantidade válida.')
    }
    if (!codigoDescricao.trim()) {
      descricaoInputRef.current?.focus()
      return alert('Informe a descrição do produto.')
    }

    const novoItem: ItemCarrinho = {
      id: Math.random().toString(36).substring(2, 9),
      categoria: 'codigo',
      nome: codigoDescricao.trim(),
      formato: '',
      gramatura: '',
      tipoCor: '',
      quantidade: qtd,
      unitario: valorUnit,
      total: qtd * valorUnit,
      codigo_servico: String(codigoEncontrado.codigo),
    }
    setCarrinho(prev => [...prev, novoItem])

    setCodigoInput('')
    setCodigoEncontrado(null)
    setCodigoNaoEncontrado(false)
    setCodigoDescricao('')
    setCodigoQuantidade('1')
    setCodigoValorUnit('0,00')

    setTimeout(() => {
      codigoInputRef.current?.focus()
    }, 50)
  }

  // ---------- Salvar ----------
  const totalGeral = carrinho.reduce((acc, item) => acc + item.total, 0)

  const handleSalvarComanda = async () => {
    if (!cliente.trim()) return alert('Por favor, preencha o nome do cliente.')
    if (carrinho.length === 0) return alert('Adicione pelo menos um item à comanda.')
    if (!session?.user?.id) return alert('Erro de autenticação. Faça login novamente.')

    setSalvando(true)
    try {
      const { data: comandaData, error: comandaError } = await supabase
        .from('comandas')
        .insert({ cliente, operador_id: session.user.id, total: totalGeral, status: 'aberta' })
        .select()
        .single()
      if (comandaError) throw comandaError

      const itensParaInserir = carrinho.map(item => ({
        comanda_id: comandaData.id,
        categoria: item.categoria,
        servico_nome: item.nome,
        formato: item.formato,
        gramatura: item.gramatura,
        tipo_ou_cor: item.tipoCor,
        quantidade: item.quantidade,
        valor_unitario: item.unitario,
        valor_total: item.total,
        codigo_servico: item.codigo_servico || null,
      }))

      const { error: itensError } = await supabase.from('comanda_itens').insert(itensParaInserir)
      if (itensError) throw itensError

      alert('Comanda salva com sucesso!')
      navigate('/')
    } catch (err: any) {
      console.error(err)
      alert('Erro ao salvar comanda: ' + err.message)
    } finally {
      setSalvando(false)
    }
  }

  // ---------- Render ----------
  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      <header className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-4 py-3 flex justify-between items-center">
          <Link to="/" className="inline-flex items-center gap-2 text-gray-600 hover:text-blue-600 font-medium">
            <ArrowLeft size={18} /> Voltar
          </Link>
          <div className="text-center">
            <h1 className="text-xl font-bold text-gray-800">Nova Comanda</h1>
            <p className="text-xs text-gray-500">Operador: {perfil?.nome}</p>
          </div>
          <div className="w-20"></div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 mt-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          {/* Abas */}
          <div className="flex flex-wrap gap-2">
            {(['impressao', 'plotagem', 'acabamento', 'digital', 'papelaria'] as Categoria[]).map(tab => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-4 py-2 rounded-t-lg font-medium text-sm transition-colors border-b-2 ${
                  activeTab === tab
                    ? 'bg-white border-blue-600 text-blue-600'
                    : 'bg-gray-100 border-transparent text-gray-500 hover:bg-gray-200'
                }`}
              >
                {tab.charAt(0).toUpperCase() + tab.slice(1)}
              </button>
            ))}
          </div>

          {/* Conteúdo da aba — cada uma é independente; espera os preços carregarem */}
          {!precosLoaded ? (
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8 text-center text-gray-400 text-sm">
              Carregando preços...
            </div>
          ) : (
            <>
              {activeTab === 'impressao' && (
                <ImpressaoTab onAdd={handleAddItem} onKeyDown={enterToNext} precos={precos} />
              )}
              {activeTab === 'plotagem' && (
                <PlotagemTab onAdd={handleAddItem} onKeyDown={enterToNext} precos={precos} />
              )}
              {activeTab === 'acabamento' && (
                <AcabamentoTab onAdd={handleAddItem} onKeyDown={enterToNext} precos={precos} />
              )}
              {activeTab === 'digital' && (
                <DigitalTab onAdd={handleAddItem} onKeyDown={enterToNext} precos={precos} />
              )}
              {activeTab === 'papelaria' && (
                <PapelariaTab
                  onAdd={handleAddItem}
                  onKeyDown={enterToNext}
                  tableRef={tableRef}
                  itensPersonalizados={itensPersonalizados}
                  onAddPersonalizado={handleAddPersonalizado}
                  onUpdatePersonalizado={handleUpdatePersonalizado}
                  onRemovePersonalizado={handleRemovePersonalizado}
                  onAddPersonalizadoToCarrinho={handleAddPersonalizadoToCarrinho}
                  precos={precos}
                />
              )}
            </>
          )}

          {/* ADICIONAR POR CÓDIGO */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-gray-800 flex items-center gap-2">
                <Hash size={18} className="text-indigo-600" />
                Adicionar por Código do Produto
              </h3>
              <span className="text-xs text-gray-400">Tabela oficial de códigos (1 a 99)</span>
            </div>

            <div className="flex flex-wrap gap-2 items-end">
              <div className="w-28">
                <label className="block text-xs font-medium text-gray-600 mb-1">Código</label>
                <input
                  ref={codigoInputRef}
                  type="text"
                  inputMode="numeric"
                  value={codigoInput}
                  onChange={e => setCodigoInput(e.target.value.replace(/\D/g, ''))}
                  onKeyDown={e => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      handleBuscarCodigo()
                    }
                  }}
                  placeholder="Ex: 44"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm text-center font-bold"
                />
              </div>
              <button
                type="button"
                onClick={handleBuscarCodigo}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-md text-sm font-bold flex items-center gap-1"
              >
                <Search size={16} /> Buscar
              </button>
            </div>

            {codigoNaoEncontrado && (
              <p className="text-xs text-red-600 font-medium">
                Código não encontrado na tabela de produtos.
              </p>
            )}

            {codigoEncontrado && (
              <div className="grid grid-cols-1 md:grid-cols-12 gap-2 items-end bg-indigo-50/50 p-3 rounded-md border border-indigo-100">
                <div className="md:col-span-5">
                  <label className="block text-xs font-medium text-gray-600 mb-1">Descrição</label>
                  <input
                    ref={descricaoInputRef}
                    type="text"
                    value={codigoDescricao}
                    onChange={e => setCodigoDescricao(e.target.value)}
                    onKeyDown={e => {
                      if (e.key === 'Enter') {
                        e.preventDefault()
                        quantidadeInputRef.current?.focus()
                        quantidadeInputRef.current?.select()
                      }
                    }}
                    className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-xs font-medium text-gray-600 mb-1">Quantidade</label>
                  <input
                    ref={quantidadeInputRef}
                    type="number"
                    min="1"
                    value={codigoQuantidade}
                    onChange={e => setCodigoQuantidade(e.target.value)}
                    onKeyDown={e => {
                      if (e.key === 'Enter') {
                        e.preventDefault()
                        valorUnitInputRef.current?.focus()
                        valorUnitInputRef.current?.select()
                      }
                    }}
                    className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm text-center"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-xs font-medium text-gray-600 mb-1">Preço Unit. (R$)</label>
                  <input
                    ref={valorUnitInputRef}
                    type="text"
                    inputMode="decimal"
                    value={codigoValorUnit}
                    onChange={e => setCodigoValorUnit(e.target.value.replace(/[^0-9,]/g, ''))}
                    onKeyDown={e => {
                      if (e.key === 'Enter') {
                        e.preventDefault()
                        handleAdicionarPorCodigo()
                      }
                    }}
                    onBlur={() => {
                      const val = parseFloat(codigoValorUnit.replace(',', '.')) || 0
                      setCodigoValorUnit(val.toFixed(2).replace('.', ','))
                    }}
                    className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm text-center"
                  />
                </div>
                <div className="md:col-span-2 text-right">
                  <label className="block text-xs font-medium text-gray-600 mb-1">Total</label>
                  <span className="font-bold text-gray-800 text-sm block py-1.5">
                    {formatCurrency(
                      (parseInt(codigoQuantidade) || 0) *
                      (parseFloat(codigoValorUnit.replace(',', '.')) || 0)
                    )}
                  </span>
                </div>
                <div className="md:col-span-1 flex justify-end">
                  <button
                    type="button"
                    onClick={handleAdicionarPorCodigo}
                    title="Adicionar item"
                    className="w-10 h-10 bg-green-600 hover:bg-green-700 text-white rounded-lg flex items-center justify-center shadow-md transition-colors"
                  >
                    <Plus size={24} strokeWidth={3} />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* RESUMO */}
        <div className="lg:col-span-1">
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 sticky top-24">
            <div className="p-4 border-b border-gray-200 bg-gray-50 rounded-t-lg flex justify-between items-center">
              <h2 className="font-bold text-gray-800">Resumo</h2>
              <span className="bg-blue-100 text-blue-800 text-xs font-bold px-2 py-1 rounded-full">
                {carrinho.length} itens
              </span>
            </div>
            <div className="max-h-[400px] overflow-y-auto p-4 space-y-3">
              {carrinho.length === 0 ? (
                <p className="text-center text-gray-400 text-sm py-8">Nenhum serviço adicionado.</p>
              ) : (
                carrinho.map(item => (
                  <div key={item.id} className="flex justify-between items-start border-b border-gray-100 pb-2">
                    <div>
                      <p className="font-medium text-gray-800">
                        {item.codigo_servico ? `#${item.codigo_servico} - ` : ''}
                        {item.nome}
                      </p>
                      <p className="text-xs text-gray-500">
                        {[item.formato, item.gramatura, item.tipoCor, `${item.quantidade} un`]
                          .filter(Boolean)
                          .join(' • ')}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-gray-800">{formatCurrency(item.total)}</p>
                      <button onClick={() => handleRemoveItem(item.id)} className="text-red-500 hover:text-red-700 mt-1">
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
            <div className="p-4 bg-gray-50 border-t border-gray-200 rounded-b-lg space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Cliente</label>
                <input
                  type="text"
                  value={cliente}
                  onChange={e => setCliente(e.target.value)}
                  placeholder="Nome do cliente"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
              <div className="flex justify-between items-center py-2 border-t border-gray-200">
                <span className="text-gray-600 font-medium">Total:</span>
                <span className="text-2xl font-bold text-red-600">{formatCurrency(totalGeral)}</span>
              </div>
              <button
                onClick={handleSalvarComanda}
                disabled={salvando}
                className="w-full flex justify-center items-center gap-2 py-3 px-4 bg-green-600 hover:bg-green-700 text-white font-bold rounded-md transition-colors disabled:opacity-50"
              >
                <Save size={18} />
                {salvando ? 'Salvando...' : 'Salvar Comanda'}
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}

// ==========================================
// ABA: IMPRESSÃO (independente)
// ==========================================
function ImpressaoTab({
  onAdd, onKeyDown, precos,
}: {
  onAdd: OnAddFn
  onKeyDown: OnKeyDownFn
  precos: PrecosMap
}) {
  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-x-auto">
      <table className="w-full text-sm text-left">
        <thead className="bg-gray-50 text-gray-600 font-medium border-b border-gray-200">
          <tr>
            <th className="p-3">Serviço</th>
            <th className="p-3 w-40">Formato</th>
            <th className="p-3 w-28">Gramatura</th>
            <th className="p-3 w-24">COR</th>
            <th className="p-3 w-20">Qtd</th>
            <th className="p-3 w-24">Unit.</th>
            <th className="p-3 w-16 text-center">Add</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {servicosConfig.impressao.map(s => (
            <LinhaImpressao key={s.nome} servico={s} onAdd={onAdd} onKeyDown={onKeyDown} precos={precos} />
          ))}
        </tbody>
      </table>
    </div>
  )
}

function LinhaImpressao({
  servico, onAdd, onKeyDown, precos,
}: {
  servico: ServicoConfig
  onAdd: OnAddFn
  onKeyDown: OnKeyDownFn
  precos: PrecosMap
}) {
  const [formato, setFormato] = useState(servico.formatos[0] || '')
  const [medidaFormato, setMedidaFormato] = useState('')
  const [gramatura, setGramatura] = useState(servico.gramaturas[0] || '')
  const [medidaGramatura, setMedidaGramatura] = useState('')
  const [tipoCor, setTipoCor] = useState(servico.opcoes[0] || '')
  const [quantidade, setQuantidade] = useState('1')
  const precoBase = precos[servico.nome] ?? 0
  const [valorUnit, setValorUnit] = useState(precoBase.toFixed(2).replace('.', ','))

  const handleAddClick = () => {
    if (formato === 'Personalizado' && !medidaFormato.trim()) {
      return alert('Preencha o formato personalizado.')
    }
    if (gramatura === 'Personalizado' && !medidaGramatura.trim()) {
      return alert('Preencha a gramatura personalizada.')
    }

    const formatoFinal = formato === 'Personalizado' ? medidaFormato : formato
    const gramaturaFinal = gramatura === 'Personalizado' ? medidaGramatura : gramatura

    onAdd('impressao', servico.nome, formatoFinal, gramaturaFinal, tipoCor, quantidade, valorUnit)

    setQuantidade('1')
    setValorUnit(precoBase.toFixed(2).replace('.', ','))
    setMedidaFormato('')
    setMedidaGramatura('')
    setFormato(servico.formatos[0] || '')
    setGramatura(servico.gramaturas[0] || '')
    setTipoCor(servico.opcoes[0] || '')
  }

  return (
    <tr className="hover:bg-gray-50 transition-colors">
      <td className="p-3 font-medium text-gray-800">{servico.nome}</td>

      <td className="p-3">
        {formato === 'Personalizado' ? (
          <input
            type="text"
            value={medidaFormato}
            onChange={e => setMedidaFormato(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder="Ex: 200 x 300 mm"
            className="w-full px-2 py-1 border border-blue-400 bg-blue-50 rounded text-sm"
          />
        ) : (
          <select
            value={formato}
            onChange={e => setFormato(e.target.value)}
            onKeyDown={onKeyDown}
            className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
          >
            {servico.formatos.map(f => <option key={f} value={f}>{f}</option>)}
          </select>
        )}
      </td>

      <td className="p-3">
        {gramatura === 'Personalizado' ? (
          <input
            type="text"
            value={medidaGramatura}
            onChange={e => setMedidaGramatura(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder="Ex: 180gr"
            className="w-full px-2 py-1 border border-blue-400 bg-blue-50 rounded text-sm"
          />
        ) : (
          <select
            value={gramatura}
            onChange={e => setGramatura(e.target.value)}
            onKeyDown={onKeyDown}
            className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
          >
            {servico.gramaturas.map(g => <option key={g} value={g}>{g}</option>)}
          </select>
        )}
      </td>

      <td className="p-3">
        <select
          value={tipoCor}
          onChange={e => setTipoCor(e.target.value)}
          onKeyDown={onKeyDown}
          className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
        >
          {servico.opcoes.map(o => <option key={o} value={o}>{o}</option>)}
        </select>
      </td>

      <td className="p-3">
        <input
          type="number"
          min="1"
          value={quantidade}
          onChange={e => setQuantidade(e.target.value)}
          onKeyDown={onKeyDown}
          className="w-full px-2 py-1 border border-gray-300 rounded text-sm text-center"
        />
      </td>
      <td className="p-3">
        <input
          type="text"
          value={valorUnit}
          onChange={e => setValorUnit(e.target.value.replace(/[^0-9,]/g, ''))}
          onKeyDown={onKeyDown}
          onBlur={() => {
            const val = parseFloat(valorUnit.replace(',', '.')) || 0
            setValorUnit(val.toFixed(2).replace('.', ','))
          }}
          className="w-full px-2 py-1 border border-gray-300 rounded text-sm text-center"
        />
      </td>
      <td className="p-3 text-center">
        <button onClick={handleAddClick} className="bg-blue-100 text-blue-600 hover:bg-blue-200 p-1.5 rounded-full">
          <Plus size={16} />
        </button>
      </td>
    </tr>
  )
}

// ==========================================
// ABA: PLOTAGEM
// ==========================================
function PlotagemTab({
  onAdd, onKeyDown, precos,
}: {
  onAdd: OnAddFn
  onKeyDown: OnKeyDownFn
  precos: PrecosMap
}) {
  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-x-auto">
      <table className="w-full text-sm text-left">
        <thead className="bg-gray-50 text-gray-600 font-medium border-b border-gray-200">
          <tr>
            <th className="p-3">Serviço</th>
            <th className="p-3 w-40">Formato</th>
            <th className="p-3 w-24">COR</th>
            <th className="p-3 w-20">Qtd</th>
            <th className="p-3 w-24">Unit.</th>
            <th className="p-3 w-16 text-center">Add</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {servicosConfig.plotagem.map(s => (
            <LinhaSimples key={s.nome} servico={s} categoria="plotagem" onAdd={onAdd} onKeyDown={onKeyDown} precos={precos} />
          ))}
        </tbody>
      </table>
    </div>
  )
}

// ==========================================
// ABA: DIGITAL
// ==========================================
function DigitalTab({
  onAdd, onKeyDown, precos,
}: {
  onAdd: OnAddFn
  onKeyDown: OnKeyDownFn
  precos: PrecosMap
}) {
  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-x-auto">
      <table className="w-full text-sm text-left">
        <thead className="bg-gray-50 text-gray-600 font-medium border-b border-gray-200">
          <tr>
            <th className="p-3">Serviço</th>
            <th className="p-3 w-40">Formato</th>
            <th className="p-3 w-32">COR</th>
            <th className="p-3 w-20">Qtd</th>
            <th className="p-3 w-24">Unit.</th>
            <th className="p-3 w-16 text-center">Add</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {servicosConfig.digital.map(s => (
            <LinhaSimples key={s.nome} servico={s} categoria="digital" onAdd={onAdd} onKeyDown={onKeyDown} precos={precos} />
          ))}
        </tbody>
      </table>
    </div>
  )
}

// Linha compartilhada apenas por Plotagem e Digital (mesma estrutura: sem gramatura)
function LinhaSimples({
  servico, categoria, onAdd, onKeyDown, precos,
}: {
  servico: ServicoConfig
  categoria: 'plotagem' | 'digital'
  onAdd: OnAddFn
  onKeyDown: OnKeyDownFn
  precos: PrecosMap
}) {
  const [formato, setFormato] = useState(servico.formatos[0] || '')
  const [medidaFormato, setMedidaFormato] = useState('')
  const [tipoCor, setTipoCor] = useState(servico.opcoes[0] || '')
  const [quantidade, setQuantidade] = useState('1')
  const precoBase = precos[servico.nome] ?? 0
  const [valorUnit, setValorUnit] = useState(precoBase.toFixed(2).replace('.', ','))

  const handleAddClick = () => {
    if (formato === 'Personalizado' && !medidaFormato.trim()) {
      return alert('Preencha o formato personalizado.')
    }

    const formatoFinal = formato === 'Personalizado' ? medidaFormato : formato
    onAdd(categoria, servico.nome, formatoFinal, '', tipoCor, quantidade, valorUnit)

    setQuantidade('1')
    setValorUnit(precoBase.toFixed(2).replace('.', ','))
    setMedidaFormato('')
    setFormato(servico.formatos[0] || '')
    setTipoCor(servico.opcoes[0] || '')
  }

  return (
    <tr className="hover:bg-gray-50 transition-colors">
      <td className="p-3 font-medium text-gray-800">{servico.nome}</td>

      <td className="p-3">
        {formato === 'Personalizado' ? (
          <input
            type="text"
            value={medidaFormato}
            onChange={e => setMedidaFormato(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder="Ex: 200 x 300 mm"
            className="w-full px-2 py-1 border border-blue-400 bg-blue-50 rounded text-sm"
          />
        ) : (
          <select
            value={formato}
            onChange={e => setFormato(e.target.value)}
            onKeyDown={onKeyDown}
            className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
          >
            {servico.formatos.map(f => <option key={f} value={f}>{f}</option>)}
          </select>
        )}
      </td>

      <td className="p-3">
        <select
          value={tipoCor}
          onChange={e => setTipoCor(e.target.value)}
          onKeyDown={onKeyDown}
          className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
        >
          {servico.opcoes.map(o => <option key={o} value={o}>{o}</option>)}
        </select>
      </td>

      <td className="p-3">
        <input
          type="number"
          min="1"
          value={quantidade}
          onChange={e => setQuantidade(e.target.value)}
          onKeyDown={onKeyDown}
          className="w-full px-2 py-1 border border-gray-300 rounded text-sm text-center"
        />
      </td>
      <td className="p-3">
        <input
          type="text"
          value={valorUnit}
          onChange={e => setValorUnit(e.target.value.replace(/[^0-9,]/g, ''))}
          onKeyDown={onKeyDown}
          onBlur={() => {
            const val = parseFloat(valorUnit.replace(',', '.')) || 0
            setValorUnit(val.toFixed(2).replace('.', ','))
          }}
          className="w-full px-2 py-1 border border-gray-300 rounded text-sm text-center"
        />
      </td>
      <td className="p-3 text-center">
        <button onClick={handleAddClick} className="bg-blue-100 text-blue-600 hover:bg-blue-200 p-1.5 rounded-full">
          <Plus size={16} />
        </button>
      </td>
    </tr>
  )
}

// ==========================================
// ABA: ACABAMENTO (independente)
// ==========================================
function AcabamentoTab({
  onAdd, onKeyDown, precos,
}: {
  onAdd: OnAddFn
  onKeyDown: OnKeyDownFn
  precos: PrecosMap
}) {
  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-x-auto">
      <table className="w-full text-sm text-left">
        <thead className="bg-gray-50 text-gray-600 font-medium border-b border-gray-200">
          <tr>
            <th className="p-3">Serviço</th>
            <th className="p-3 w-40">Formato</th>
            <th className="p-3 w-32">TIPO</th>
            <th className="p-3 w-20">Qtd</th>
            <th className="p-3 w-24">Unit.</th>
            <th className="p-3 w-16 text-center">Add</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {servicosConfig.acabamento.map(s => {
            if (SERVICOS_DESCRICAO_UNICA.includes(s.nome)) {
              return <LinhaServicoExterno key={s.nome} onAdd={onAdd} onKeyDown={onKeyDown} precos={precos} />
            }
            return <LinhaAcabamento key={s.nome} servico={s} onAdd={onAdd} onKeyDown={onKeyDown} precos={precos} />
          })}
        </tbody>
      </table>
    </div>
  )
}

function LinhaAcabamento({
  servico, onAdd, onKeyDown, precos,
}: {
  servico: ServicoConfig
  onAdd: OnAddFn
  onKeyDown: OnKeyDownFn
  precos: PrecosMap
}) {
  const opcoesFormato = ACABAMENTO_FORMATO_OPCOES[servico.nome] || []
  const temOpcoesFormato = opcoesFormato.length > 0
  const tipoInputLivre = ACABAMENTO_TIPO_INPUT_LIVRE.includes(servico.nome)

  const [formato, setFormato] = useState(temOpcoesFormato ? opcoesFormato[0] : '')
  const [medidaFormato, setMedidaFormato] = useState('')
  const [tipoCor, setTipoCor] = useState(servico.opcoes[0] || '')
  const [medidaTipoCor, setMedidaTipoCor] = useState('')
  const [quantidade, setQuantidade] = useState('1')
  const precoBase = precos[servico.nome] ?? 0
  const [valorUnit, setValorUnit] = useState(precoBase.toFixed(2).replace('.', ','))

  const handleAddClick = () => {
    if (temOpcoesFormato) {
      if (formato === '__outro__' && !medidaFormato.trim()) {
        return alert('Preencha a opção de acabamento (Formato).')
      }
    } else if (!medidaFormato.trim()) {
      return alert('Preencha a opção de acabamento (Formato).')
    }

    if (tipoInputLivre && !medidaTipoCor.trim()) {
      return alert('Preencha o TIPO.')
    }

    const formatoFinal = temOpcoesFormato
      ? (formato === '__outro__' ? medidaFormato.trim() : formato)
      : medidaFormato.trim()
    const tipoCorFinal = tipoInputLivre ? medidaTipoCor : tipoCor

    onAdd('acabamento', servico.nome, formatoFinal, '', tipoCorFinal, quantidade, valorUnit)

    setQuantidade('1')
    setValorUnit(precoBase.toFixed(2).replace('.', ','))
    setMedidaFormato('')
    setMedidaTipoCor('')
    setFormato(temOpcoesFormato ? opcoesFormato[0] : '')
    if (!tipoInputLivre) setTipoCor(servico.opcoes[0] || '')
  }

  return (
    <tr className="hover:bg-gray-50 transition-colors">
      <td className="p-3 font-medium text-gray-800">{servico.nome}</td>

      <td className="p-3">
        {temOpcoesFormato ? (
          <div className="space-y-1">
            <select
              value={formato}
              onChange={e => setFormato(e.target.value)}
              onKeyDown={onKeyDown}
              className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
            >
              {opcoesFormato.map(f => <option key={f} value={f}>{f}</option>)}
              <option value="__outro__">Outro…</option>
            </select>
            {formato === '__outro__' && (
              <input
                type="text"
                value={medidaFormato}
                onChange={e => setMedidaFormato(e.target.value)}
                onKeyDown={onKeyDown}
                placeholder="Digite a opção..."
                className="w-full px-2 py-1 border border-blue-400 bg-blue-50 rounded text-sm"
              />
            )}
          </div>
        ) : (
          <input
            type="text"
            value={medidaFormato}
            onChange={e => setMedidaFormato(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder="Digite a opção..."
            className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
          />
        )}
      </td>

      <td className="p-3">
        {tipoInputLivre ? (
          <input
            type="text"
            value={medidaTipoCor}
            onChange={e => setMedidaTipoCor(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder="Ex: Prata, Dourado..."
            className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
          />
        ) : (
          <select
            value={tipoCor}
            onChange={e => setTipoCor(e.target.value)}
            onKeyDown={onKeyDown}
            className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
          >
            {servico.opcoes.map(o => <option key={o} value={o}>{o}</option>)}
          </select>
        )}
      </td>

      <td className="p-3">
        <input
          type="number"
          min="1"
          value={quantidade}
          onChange={e => setQuantidade(e.target.value)}
          onKeyDown={onKeyDown}
          className="w-full px-2 py-1 border border-gray-300 rounded text-sm text-center"
        />
      </td>
      <td className="p-3">
        <input
          type="text"
          value={valorUnit}
          onChange={e => setValorUnit(e.target.value.replace(/[^0-9,]/g, ''))}
          onKeyDown={onKeyDown}
          onBlur={() => {
            const val = parseFloat(valorUnit.replace(',', '.')) || 0
            setValorUnit(val.toFixed(2).replace('.', ','))
          }}
          className="w-full px-2 py-1 border border-gray-300 rounded text-sm text-center"
        />
      </td>
      <td className="p-3 text-center">
        <button onClick={handleAddClick} className="bg-blue-100 text-blue-600 hover:bg-blue-200 p-1.5 rounded-full">
          <Plus size={16} />
        </button>
      </td>
    </tr>
  )
}

function LinhaServicoExterno({
  onAdd, onKeyDown, precos,
}: {
  onAdd: OnAddFn
  onKeyDown: OnKeyDownFn
  precos: PrecosMap
}) {
  const precoBase = precos['Serviço Externo'] ?? 0
  const [descricao, setDescricao] = useState('')
  const [valorUnit, setValorUnit] = useState(precoBase.toFixed(2).replace('.', ','))

  const handleAddClick = () => {
    if (!descricao.trim()) return alert('Descreva o serviço externo.')
    onAdd('acabamento', 'Serviço Externo', descricao, '', '', '1', valorUnit)
    setDescricao('')
    setValorUnit(precoBase.toFixed(2).replace('.', ','))
  }

  return (
    <tr className="hover:bg-gray-50 transition-colors bg-purple-50/30">
      <td className="p-3 font-medium text-gray-800">Serviço Externo</td>
      <td className="p-3" colSpan={3}>
        <input
          type="text"
          value={descricao}
          onChange={e => setDescricao(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder="Descreva o serviço externo (ex: Revelação de fotos, Encadernação térmica...)"
          className="w-full px-2 py-1 border border-purple-300 bg-purple-50 rounded text-sm"
        />
      </td>
      <td className="p-3">
        <input
          type="text"
          value={valorUnit}
          onChange={e => setValorUnit(e.target.value.replace(/[^0-9,]/g, ''))}
          onKeyDown={onKeyDown}
          onBlur={() => {
            const val = parseFloat(valorUnit.replace(',', '.')) || 0
            setValorUnit(val.toFixed(2).replace('.', ','))
          }}
          className="w-full px-2 py-1 border border-gray-300 rounded text-sm text-center"
        />
      </td>
      <td className="p-3 text-center">
        <button
          onClick={handleAddClick}
          disabled={!descricao.trim()}
          className="bg-purple-100 text-purple-600 hover:bg-purple-200 p-1.5 rounded-full disabled:opacity-30 disabled:cursor-not-allowed"
        >
          <Plus size={16} />
        </button>
      </td>
    </tr>
  )
}

// ==========================================
// ABA: PAPELARIA (independente)
// ==========================================
function PapelariaTab({
  onAdd,
  onKeyDown,
  tableRef,
  itensPersonalizados,
  onAddPersonalizado,
  onUpdatePersonalizado,
  onRemovePersonalizado,
  onAddPersonalizadoToCarrinho,
  precos,
}: {
  onAdd: OnAddFn
  onKeyDown: OnKeyDownFn
  tableRef: RefObject<HTMLTableElement | null>
  itensPersonalizados: ItemPapelariaPersonalizado[]
  onAddPersonalizado: () => void
  onUpdatePersonalizado: (id: string, campo: keyof ItemPapelariaPersonalizado, valor: string) => void
  onRemovePersonalizado: (id: string) => void
  onAddPersonalizadoToCarrinho: (item: ItemPapelariaPersonalizado) => void
  precos: PrecosMap
}) {
  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-x-auto">
      <table ref={tableRef} className="w-full text-sm text-left">
        <thead className="bg-gray-50 text-gray-600 font-medium border-b border-gray-200">
          <tr>
            <th className="p-3">Produto</th>
            <th className="p-3 w-20">Quant.</th>
            <th className="p-3 w-24">Unit.</th>
            <th className="p-3 w-24">Total</th>
            <th className="p-3 w-16 text-center">Add</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {servicosConfig.papelaria.map(s => (
            <LinhaPapelaria key={s.nome} servico={s} onAdd={onAdd} onKeyDown={onKeyDown} precos={precos} />
          ))}
          {itensPersonalizados.map(item => (
            <LinhaPersonalizada
              key={item.id}
              item={item}
              onUpdate={onUpdatePersonalizado}
              onAdd={onAddPersonalizadoToCarrinho}
              onRemove={onRemovePersonalizado}
              onKeyDown={onKeyDown}
            />
          ))}
          <tr className="hover:bg-blue-50 transition-colors cursor-pointer" onClick={onAddPersonalizado}>
            <td className="p-3 text-blue-600 font-medium" colSpan={4}>
              <Plus size={16} className="inline mr-2" />
              Personalizar / Adicionar outro produto
            </td>
            <td className="p-3 text-center">
              <button className="bg-blue-100 text-blue-600 hover:bg-blue-200 p-1.5 rounded-full">
                <Plus size={16} />
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  )
}

function LinhaPapelaria({
  servico, onAdd, onKeyDown, precos,
}: {
  servico: ServicoConfig
  onAdd: OnAddFn
  onKeyDown: OnKeyDownFn
  precos: PrecosMap
}) {
  const [quantidade, setQuantidade] = useState('1')
  const precoBase = precos[servico.nome] ?? 0
  const [valorUnit, setValorUnit] = useState(precoBase.toFixed(2).replace('.', ','))

  const qtdNum = parseInt(quantidade) || 0
  const unitNum = parseFloat(valorUnit.replace(',', '.')) || 0
  const total = qtdNum * unitNum
  const totalFormatado = total.toFixed(2).replace('.', ',')

  const handleAddClick = () => {
    onAdd('papelaria', servico.nome, '', '', '', quantidade, valorUnit)
    setQuantidade('1')
    setValorUnit(precoBase.toFixed(2).replace('.', ','))
  }

  return (
    <tr className="hover:bg-gray-50 transition-colors">
      <td className="p-3 font-medium text-gray-800">{servico.nome}</td>
      <td className="p-3">
        <input
          type="number"
          min="1"
          value={quantidade}
          onChange={e => setQuantidade(e.target.value)}
          onKeyDown={onKeyDown}
          className="w-full px-2 py-1 border border-gray-300 rounded text-sm text-center"
        />
      </td>
      <td className="p-3">
        <input
          type="text"
          value={valorUnit}
          onChange={e => setValorUnit(e.target.value.replace(/[^0-9,]/g, ''))}
          onKeyDown={onKeyDown}
          onBlur={() => {
            const val = parseFloat(valorUnit.replace(',', '.')) || 0
            setValorUnit(val.toFixed(2).replace('.', ','))
          }}
          className="w-full px-2 py-1 border border-gray-300 rounded text-sm text-center"
        />
      </td>
      <td className="p-3 text-center font-semibold text-gray-800">
        R$ {totalFormatado}
      </td>
      <td className="p-3 text-center">
        <button
          onClick={handleAddClick}
          disabled={qtdNum <= 0 || unitNum <= 0}
          className="bg-blue-100 text-blue-600 hover:bg-blue-200 p-1.5 rounded-full disabled:opacity-30 disabled:cursor-not-allowed"
        >
          <Plus size={16} />
        </button>
      </td>
    </tr>
  )
}

function LinhaPersonalizada({
  item,
  onUpdate,
  onAdd,
  onRemove,
  onKeyDown,
}: {
  item: ItemPapelariaPersonalizado
  onUpdate: (id: string, campo: keyof ItemPapelariaPersonalizado, valor: string) => void
  onAdd: (item: ItemPapelariaPersonalizado) => void
  onRemove: (id: string) => void
  onKeyDown: OnKeyDownFn
}) {
  const qtdNum = parseInt(item.quantidade) || 0
  const unitNum = parseFloat(item.unitario.replace(',', '.')) || 0
  const total = qtdNum * unitNum
  const totalFormatado = total.toFixed(2).replace('.', ',')

  return (
    <tr className="hover:bg-yellow-50 transition-colors bg-yellow-50/30">
      <td className="p-3">
        <input
          type="text"
          value={item.descricao}
          onChange={e => onUpdate(item.id, 'descricao', e.target.value)}
          onKeyDown={onKeyDown}
          placeholder="Nome do produto..."
          className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
        />
      </td>
      <td className="p-3">
        <input
          type="number"
          min="1"
          value={item.quantidade}
          onChange={e => onUpdate(item.id, 'quantidade', e.target.value)}
          onKeyDown={onKeyDown}
          className="w-full px-2 py-1 border border-gray-300 rounded text-sm text-center"
        />
      </td>
      <td className="p-3">
        <input
          type="text"
          value={item.unitario}
          onChange={e => onUpdate(item.id, 'unitario', e.target.value.replace(/[^0-9,]/g, ''))}
          onKeyDown={onKeyDown}
          onBlur={() => {
            const val = parseFloat(item.unitario.replace(',', '.')) || 0
            onUpdate(item.id, 'unitario', val.toFixed(2).replace('.', ','))
          }}
          className="w-full px-2 py-1 border border-gray-300 rounded text-sm text-center"
        />
      </td>
      <td className="p-3 text-center font-semibold text-gray-800">
        R$ {totalFormatado}
      </td>
      <td className="p-3 text-center flex justify-center gap-1">
        <button
          onClick={() => onAdd(item)}
          disabled={!item.descricao.trim() || qtdNum <= 0 || unitNum <= 0}
          className="bg-green-100 text-green-600 hover:bg-green-200 p-1.5 rounded-full disabled:opacity-30 disabled:cursor-not-allowed"
          title="Adicionar ao carrinho"
        >
          <Plus size={16} />
        </button>
        <button
          onClick={() => onRemove(item.id)}
          className="bg-red-100 text-red-600 hover:bg-red-200 p-1.5 rounded-full"
          title="Remover linha"
        >
          <Trash2 size={16} />
        </button>
      </td>
    </tr>
  )
}
