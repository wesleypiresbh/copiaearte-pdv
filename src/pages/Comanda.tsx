import { useState, useCallback, type KeyboardEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowLeft, Plus, Trash2, Save } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { supabase } from '../lib/supabase'

// ==========================================
// HOOK: Enter avança para o próximo campo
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

// ==========================================
// TIPOS E DADOS ESTÁTICOS
// ==========================================
type Categoria = 'impressao' | 'plotagem' | 'acabamento' | 'digital' | 'papelaria'

interface ServicoConfig {
  nome: string
  formatos: string[]
  gramaturas: string[]
  opcoes: string[]
}

interface ItemCarrinho {
  id: string
  nome: string
  formato: string
  gramatura: string
  tipoCor: string
  quantidade: number
  unitario: number
  total: number
}

interface ItemPapelariaPersonalizado {
  id: string
  descricao: string
  quantidade: string
  unitario: string
}

// Acabamento: serviços cujo FORMATO é input livre
const ACABAMENTO_FORMATO_INPUT_LIVRE = ['Vinco']

// Acabamento: serviços cujo TIPO é input livre
const ACABAMENTO_TIPO_INPUT_LIVRE = ['Corte', 'Vinco', 'Banner']

// Acabamento: serviços cujo FORMATO é select
const ACABAMENTO_FORMATO_SELECT: Record<string, string[]> = {
  'Corte': ['Grafhtec', 'Manual'],
  'Banner': ['Bastão', 'Canaleta', 'Ilhós'],
}

// Serviços com layout "descrição única" (sem Formato/Tipo/Qtd)
const SERVICOS_DESCRICAO_UNICA = ['Serviço Externo']

const servicosConfig: Record<Categoria, ServicoConfig[]> = {
  impressao: [
    { nome: 'Cópia',             formatos: ['A4 Frente', 'A4 Frente Verso', 'A3 Frente', 'A3 Frente Verso'], gramaturas: ['75gr', '90gr', '120gr', 'Personalizado'], opcoes: ['P&B', 'Cor'] },
    { nome: 'Impressão AP',      formatos: ['A4 Frente', 'A4 Frente Verso', 'A3 Frente', 'A3 Frente Verso'], gramaturas: ['75gr', '90gr', '120gr', 'Personalizado'], opcoes: ['P&B', 'Cor'] },
    { nome: 'Impres. Couchê',    formatos: ['A4', 'A3', 'A3+', 'Personalizado'],                              gramaturas: ['90gr', '115gr', '150gr', 'Personalizado'], opcoes: ['P&B', 'Cor'] },
    { nome: 'Impressão Vinil',   formatos: ['A4', 'A3', 'Personalizado'],                                      gramaturas: ['75gr', '90gr', 'Personalizado'],           opcoes: ['P&B', 'Cor'] },
    { nome: 'Impressão Adesivo', formatos: ['A4', 'A3', 'Personalizado'],                                      gramaturas: ['75gr', '90gr', 'Personalizado'],           opcoes: ['P&B', 'Cor'] },
  ],
  plotagem: [
    { nome: 'Plotagem AP',    formatos: ['A0', 'A1', 'A2', 'A3', 'Personalizado'], gramaturas: [], opcoes: ['P&B', 'Cor'] },
    { nome: 'Plotagem Gloss', formatos: ['A0', 'A1', 'A2', 'A3', 'Personalizado'], gramaturas: [], opcoes: ['P&B', 'Cor'] },
    { nome: 'Banner Lona',    formatos: ['90x200cm', '100x200cm', 'Personalizado'], gramaturas: [], opcoes: ['P&B', 'Cor'] },
  ],
  acabamento: [
    { nome: 'Encadernação',    formatos: ['Espiral', 'Capa Dura', 'Wire-O', 'Caneco'],    gramaturas: [], opcoes: ['Tipo 01', 'Tipo 02', 'Tipo 03', 'Tipo 04'] },
    { nome: 'Plastificação',   formatos: ['Fosca', 'Brilhante', 'Personalizado'],          gramaturas: [], opcoes: ['Tipo 01', 'Tipo 02', 'Tipo 03', 'Tipo 04'] },
    { nome: 'Corte',           formatos: [], gramaturas: [], opcoes: [] },
    { nome: 'Vinco',           formatos: [], gramaturas: [], opcoes: [] },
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
  'Vinco': 3.00,
  'Banner': 5.00,
  'Serviço Externo': 0.00,
  'Scanner': 3.00,
  'Caneta Bic trad. Preta': 2.00,
  'Caneta Bic trad. Azul': 2.00,
  'Caneta Bic trad. Vermelha': 2.00,
}

// ==========================================
// COMPONENTE PRINCIPAL
// ==========================================
export default function Comanda() {
  const { perfil, session } = useAuth()
  const navigate = useNavigate()
  const enterToNext = useEnterToNext()

  const [activeTab, setActiveTab] = useState<Categoria>('impressao')
  const [carrinho, setCarrinho] = useState<ItemCarrinho[]>([])
  const [cliente, setCliente] = useState('')
  const [salvando, setSalvando] = useState(false)
  const [itensPersonalizados, setItensPersonalizados] = useState<ItemPapelariaPersonalizado[]>([])

  const formatCurrency = (value: number) =>
    value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

  const handleAddItem = (
    servicoNome: string,
    formato: string,
    gramatura: string,
    tipoCor: string,
    qtdStr: string,
    valorStr: string,
  ) => {
    const qtd = parseInt(qtdStr) || 0
    const valorUnit = parseFloat(valorStr.replace(',', '.')) || 0
    if (qtd <= 0 || valorUnit < 0) return

    const novoItem: ItemCarrinho = {
      id: Math.random().toString(36).substring(2, 9),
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

  const handleAddPersonalizado = () => {
    const novoItem: ItemPapelariaPersonalizado = {
      id: Math.random().toString(36).substring(2, 9),
      descricao: '',
      quantidade: '1',
      unitario: '0,00',
    }
    setItensPersonalizados(prev => [...prev, novoItem])
    setTimeout(() => {
      const table = document.querySelector('table')
      if (!table) return
      const inputs = Array.from(table.querySelectorAll<HTMLElement>('input:not([disabled])'))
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

  const handleRemoveItem = (id: string) => {
    setCarrinho(prev => prev.filter(item => item.id !== id))
  }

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
        categoria: activeTab,
        servico_nome: item.nome,
        formato: item.formato,
        gramatura: item.gramatura,
        tipo_ou_cor: item.tipoCor,
        quantidade: item.quantidade,
        valor_unitario: item.unitario,
        valor_total: item.total,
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
          <div className="flex flex-wrap gap-2">
            {(Object.keys(servicosConfig) as Categoria[]).map(tab => (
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

          <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-gray-50 text-gray-600 font-medium border-b border-gray-200">
                <tr>
                  {activeTab === 'papelaria' ? (
                    <>
                      <th className="p-3">Produto</th>
                      <th className="p-3 w-20">Quant.</th>
                      <th className="p-3 w-24">Unit.</th>
                      <th className="p-3 w-24">Total</th>
                      <th className="p-3 w-16 text-center">Add</th>
                    </>
                  ) : (
                    <>
                      <th className="p-3">Serviço</th>
                      <th className="p-3 w-36">Formato</th>
                      {activeTab === 'impressao' ? <th className="p-3 w-24">Gramatura</th> : null}
                      <th className="p-3 w-32">{activeTab === 'acabamento' ? 'TIPO' : 'COR'}</th>
                      <th className="p-3 w-20">Qtd</th>
                      <th className="p-3 w-24">Unit.</th>
                      <th className="p-3 w-16 text-center">Add</th>
                    </>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {servicosConfig[activeTab].map((servico, idx) => (
                  <LinhaServico
                    key={idx}
                    servico={servico}
                    categoria={activeTab}
                    onAdd={handleAddItem}
                    onKeyDown={enterToNext}
                  />
                ))}
                {activeTab === 'papelaria' && itensPersonalizados.map(item => (
                  <LinhaPersonalizada
                    key={item.id}
                    item={item}
                    onUpdate={handleUpdatePersonalizado}
                    onAdd={handleAddPersonalizadoToCarrinho}
                    onRemove={handleRemovePersonalizado}
                    onKeyDown={enterToNext}
                  />
                ))}
                {activeTab === 'papelaria' && (
                  <tr className="hover:bg-blue-50 transition-colors cursor-pointer" onClick={handleAddPersonalizado}>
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
                )}
              </tbody>
            </table>
          </div>
        </div>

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
                      <p className="font-medium text-gray-800">{item.nome}</p>
                      <p className="text-xs text-gray-500">
                        {item.formato} {item.gramatura && `• ${item.gramatura}`} • {item.tipoCor} • {item.quantidade} un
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
                  onKeyDown={enterToNext}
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
// COMPONENTE DA LINHA (serviços fixos)
// ==========================================
function LinhaServico({
  servico,
  categoria,
  onAdd,
  onKeyDown,
}: {
  servico: ServicoConfig
  categoria: Categoria
  onAdd: any
  onKeyDown: (e: KeyboardEvent<HTMLElement>) => void
}) {
  const formatoInputLivre = categoria === 'acabamento' && ACABAMENTO_FORMATO_INPUT_LIVRE.includes(servico.nome)
  const tipoInputLivre = categoria === 'acabamento' && ACABAMENTO_TIPO_INPUT_LIVRE.includes(servico.nome)
  const formatoSelect = categoria === 'acabamento' ? ACABAMENTO_FORMATO_SELECT[servico.nome] : undefined
  const descricaoUnica = SERVICOS_DESCRICAO_UNICA.includes(servico.nome)

  const [formato, setFormato] = useState(formatoSelect ? formatoSelect[0] : (servico.formatos[0] || ''))
  const [medidaFormato, setMedidaFormato] = useState('')
  const [gramatura, setGramatura] = useState(servico.gramaturas[0] || '')
  const [medidaGramatura, setMedidaGramatura] = useState('')
  const [tipoCor, setTipoCor] = useState(servico.opcoes[0] || '')
  const [medidaTipoCor, setMedidaTipoCor] = useState('')
  const [quantidade, setQuantidade] = useState('1')
  const [descricao, setDescricao] = useState('')
  const precoBase = precosExemplo[servico.nome] || 0
  const [valorUnit, setValorUnit] = useState(precoBase.toFixed(2).replace('.', ','))

  const handleAddClick = () => {
    const formatoFinal = formatoSelect
      ? formato
      : formatoInputLivre
        ? medidaFormato
        : (formato === 'Personalizado' ? medidaFormato : formato)
    const gramaturaFinal = gramatura === 'Personalizado' ? medidaGramatura : gramatura
    const tipoCorFinal = tipoInputLivre
      ? medidaTipoCor
      : (tipoCor === 'Personalizado' ? medidaTipoCor : tipoCor)

    if (descricaoUnica) {
      if (!descricao.trim()) return
      onAdd(servico.nome, descricao, '', '', '1', valorUnit)
      setDescricao('')
      setValorUnit('0,00')
      return
    }

    onAdd(servico.nome, formatoFinal, gramaturaFinal, tipoCorFinal, quantidade, valorUnit)
    setQuantidade('1')
    setValorUnit(precoBase.toFixed(2).replace('.', ','))
    setMedidaFormato('')
    setMedidaGramatura('')
    setMedidaTipoCor('')
  }

  // ==========================================
  // SERVIÇO EXTERNO: descrição única (colspan)
  // ==========================================
  if (descricaoUnica) {
    return (
      <tr className="hover:bg-gray-50 transition-colors bg-purple-50/30">
        <td className="p-3 font-medium text-gray-800">{servico.nome}</td>
        <td className="p-3" colSpan={categoria === 'impressao' ? 4 : 3}>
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
  // PAPELARIA: Produto | Quant. | Unit. | Total | Add
  // ==========================================
  if (categoria === 'papelaria') {
    const qtdNum = parseInt(quantidade) || 0
    const unitNum = parseFloat(valorUnit.replace(',', '.')) || 0
    const total = qtdNum * unitNum
    const totalFormatado = total.toFixed(2).replace('.', ',')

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

  // ==========================================
  // OUTRAS CATEGORIAS
  // ==========================================
  return (
    <tr className="hover:bg-gray-50 transition-colors">
      <td className="p-3 font-medium text-gray-800">{servico.nome}</td>

      {/* COLUNA FORMATO */}
      <td className="p-3">
        {formatoSelect ? (
          <select value={formato} onChange={e => setFormato(e.target.value)} onKeyDown={onKeyDown} className="w-full px-2 py-1 border border-gray-300 rounded text-sm">
            {formatoSelect.map(f => <option key={f} value={f}>{f}</option>)}
          </select>
        ) : formatoInputLivre ? (
          <input
            type="text"
            value={medidaFormato}
            onChange={e => setMedidaFormato(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder="Ex: A4, 100x200mm..."
            className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
          />
        ) : formato === 'Personalizado' ? (
          <input
            type="text"
            value={medidaFormato}
            onChange={e => setMedidaFormato(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder="Ex: 200 x 300 mm"
            className="w-full px-2 py-1 border border-blue-400 bg-blue-50 rounded text-sm"
          />
        ) : (
          <select value={formato} onChange={e => setFormato(e.target.value)} onKeyDown={onKeyDown} className="w-full px-2 py-1 border border-gray-300 rounded text-sm">
            {servico.formatos.map(f => <option key={f} value={f}>{f}</option>)}
          </select>
        )}
      </td>

      {/* COLUNA GRAMATURA (só impressão) */}
      {categoria === 'impressao' && (
        <td className="p-3">
          {gramatura === 'Personalizado' ? (
            <input
              type="text"
              value={medidaGramatura}
              onChange={e => setMedidaGramatura(e.target.value)}
              onKeyDown={onKeyDown}
              placeholder="Ex: 200 x 300 mm"
              className="w-full px-2 py-1 border border-blue-400 bg-blue-50 rounded text-sm"
            />
          ) : (
            <select value={gramatura} onChange={e => setGramatura(e.target.value)} onKeyDown={onKeyDown} className="w-full px-2 py-1 border border-gray-300 rounded text-sm">
              {servico.gramaturas.map(g => <option key={g} value={g}>{g}</option>)}
            </select>
          )}
        </td>
      )}

      {/* COLUNA TIPO / COR */}
      <td className="p-3">
        {tipoInputLivre ? (
          <input
            type="text"
            value={medidaTipoCor}
            onChange={e => setMedidaTipoCor(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder="Ex: Dourado, Prateado..."
            className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
          />
        ) : tipoCor === 'Personalizado' ? (
          <input
            type="text"
            value={medidaTipoCor}
            onChange={e => setMedidaTipoCor(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder="Ex: Dourado, Prateado..."
            className="w-full px-2 py-1 border border-blue-400 bg-blue-50 rounded text-sm"
          />
        ) : (
          <select value={tipoCor} onChange={e => setTipoCor(e.target.value)} onKeyDown={onKeyDown} className="w-full px-2 py-1 border border-gray-300 rounded text-sm">
            {servico.opcoes.map(o => <option key={o} value={o}>{o}</option>)}
          </select>
        )}
      </td>

      <td className="p-3">
        <input type="number" min="1" value={quantidade} onChange={e => setQuantidade(e.target.value)} onKeyDown={onKeyDown} className="w-full px-2 py-1 border border-gray-300 rounded text-sm text-center" />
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
// COMPONENTE DA LINHA PERSONALIZADA (Papelaria)
// ==========================================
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
  onKeyDown: (e: KeyboardEvent<HTMLElement>) => void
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
