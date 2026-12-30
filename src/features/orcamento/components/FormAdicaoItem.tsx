import { useState } from 'react'
import { Plus, Package, FileText, Building2 } from 'lucide-react'
import { useCodigosProdutos } from '../../comanda/hooks/useCodigosProdutos'
import { useEnterToNext } from '../../comanda/hooks/useEnterToNext'
import {
  formatCurrencyInput,
  parseCurrency,
  onlyDecimalChars,
} from '../../comanda/utils/format'
import {
  FORNECEDORES_ESPECIAL,
  CODIGO_TERCEIRIZADO,
  SERVICOS_FORNECEDOR,
  SUBOPCOES_SERVICO,
  OPCAO_PERSONALIZADO,
} from '../constants/orcamento'
import type { NovoItemOrcamentoInput } from '../types'

interface Props {
  onAdd: (input: NovoItemOrcamentoInput) => void
}

type AbaModo = 'padrao' | 'externo'

export function FormAdicaoItem({ onAdd }: Props) {
  const codigos = useCodigosProdutos()
  const enterToNext = useEnterToNext()

  const [abaAtiva, setAbaAtiva] = useState<AbaModo>('padrao')

  // --- Campos do modo Padrão ---
  const [codigoBusca, setCodigoBusca] = useState('')
  const [qtdPadrao, setQtdPadrao] = useState('1')
  const [valorUnitPadrao, setValorUnitPadrao] = useState('0,00')

  // --- Campos do modo Externo (Terceirizado) ---
  const [fornecedor, setFornecedor] = useState('')
  const [tipoServico, setTipoServico] = useState('')
  const [subopcaoServico, setSubopcaoServico] = useState('')
  const [descricao, setDescricao] = useState('')
  const [qtdExterno, setQtdExterno] = useState('1')
  const [custoFornecedor, setCustoFornecedor] = useState('')
  const [precoCliente, setPrecoCliente] = useState('')

  // --- Derivados ---
  const opcoesServico = fornecedor ? (SERVICOS_FORNECEDOR[fornecedor] ?? []) : []
  const temSubopcoes = tipoServico && SUBOPCOES_SERVICO[tipoServico]
  const subopcoes = temSubopcoes ? SUBOPCOES_SERVICO[tipoServico] : []

  const qtdPadraoNum = parseInt(qtdPadrao) || 0
  const unitPadraoNum = parseCurrency(valorUnitPadrao)
  const subtotalPadrao = qtdPadraoNum * unitPadraoNum

  const qtdExternoNum = parseInt(qtdExterno) || 0
  const precoNum = parseCurrency(precoCliente)
  const custoNum = parseCurrency(custoFornecedor)
  const subtotalExterno = qtdExternoNum * precoNum
  const temCusto = custoNum > 0
  const margem = precoNum - custoNum
  const margemPercentual = temCusto ? (margem / custoNum) * 100 : 0

  // --- Handlers ---
  const handleBuscarCodigo = (codigoDigitado: string) => {
    const produto = codigos.find(p => String(p.codigo) === codigoDigitado.trim())
    if (produto) {
      setCodigoBusca(`${produto.codigo} - ${produto.descricao}`)
      setValorUnitPadrao(formatCurrencyInput(produto.preco_base))
    }
  }

  const handleMudarFornecedor = (novoFornecedor: string) => {
    setFornecedor(novoFornecedor)
    setTipoServico('')
    setSubopcaoServico('')
    setDescricao('')
  }

  const handleMudarTipoServico = (tipo: string) => {
    setTipoServico(tipo)
    setSubopcaoServico('')
    setDescricao('')
  }

  const handleMudarSubopcao = (subopcao: string) => {
    setSubopcaoServico(subopcao)
    if (subopcao === OPCAO_PERSONALIZADO) {
      setDescricao('')
    } else if (subopcao) {
      setDescricao(subopcao)
    }
  }

  const handleAdicionarPadrao = () => {
    if (!codigoBusca.trim() || qtdPadraoNum <= 0 || unitPadraoNum <= 0) return
    const codigoMatch = codigoBusca.match(/^(\d+)\s*-\s*/)
    onAdd({
      codigo_servico: codigoMatch ? codigoMatch[1] : '0',
      descricao: codigoBusca,
      quantidade: qtdPadrao,
      valor_unitario: valorUnitPadrao,
    })
    setCodigoBusca('')
    setQtdPadrao('1')
    setValorUnitPadrao('0,00')
  }

  const handleAdicionarExterno = () => {
    if (!fornecedor || !tipoServico || precoNum <= 0) return
    if (temSubopcoes && !subopcaoServico) return

    const isPersonalizado = tipoServico === OPCAO_PERSONALIZADO || subopcaoServico === OPCAO_PERSONALIZADO
    if (isPersonalizado && !descricao.trim()) return

    const descricaoFinal = descricao.trim() || (subopcaoServico && subopcaoServico !== OPCAO_PERSONALIZADO ? subopcaoServico : tipoServico)
    const descricaoCompleta = subopcaoServico && subopcaoServico !== OPCAO_PERSONALIZADO
      ? `${tipoServico} - ${subopcaoServico}`
      : descricaoFinal

    // ✅ CORREÇÃO: não passar `valor_total` — deixar o hook calcular total = qtd × unitário
    onAdd({
      codigo_servico: String(CODIGO_TERCEIRIZADO),
      descricao: descricaoCompleta,
      quantidade: qtdExterno,
      valor_unitario: precoCliente,
      // valor_total REMOVIDO — o hook calcula corretamente
      fornecedor,
      custo_fornecedor: temCusto ? custoFornecedor : undefined,
    })

    setFornecedor('')
    setTipoServico('')
    setSubopcaoServico('')
    setDescricao('')
    setQtdExterno('1')
    setCustoFornecedor('')
    setPrecoCliente('')
  }

  const podeAdicionarPadrao = codigoBusca.trim() !== '' && qtdPadraoNum > 0 && unitPadraoNum > 0
  const isPersonalizadoExterno = tipoServico === OPCAO_PERSONALIZADO || subopcaoServico === OPCAO_PERSONALIZADO
  const podeAdicionarExterno =
    fornecedor !== '' &&
    tipoServico !== '' &&
    (!temSubopcoes || subopcaoServico !== '') &&
    precoNum > 0 &&
    (!isPersonalizadoExterno || descricao.trim() !== '')

  return (
    <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 space-y-4">
      <h2 className="text-sm font-semibold text-gray-900 uppercase tracking-wider flex items-center gap-2">
        <Plus className="w-4 h-4" />
        Adicionar Item ao Orçamento
      </h2>

      {/* ============ ABAS ============ */}
      <div className="flex gap-2 border-b border-gray-200">
        <button
          type="button"
          onClick={() => setAbaAtiva('padrao')}
          className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
            abaAtiva === 'padrao'
              ? 'border-blue-600 text-blue-700 bg-blue-50/50'
              : 'border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-50'
          }`}
        >
          <FileText className="w-4 h-4" />
          Serviço Padrão
          <span className="text-xs text-gray-400">(tabela Códigos e Preços)</span>
        </button>
        <button
          type="button"
          onClick={() => setAbaAtiva('externo')}
          className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
            abaAtiva === 'externo'
              ? 'border-orange-500 text-orange-700 bg-orange-50/50'
              : 'border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-50'
          }`}
        >
          <Building2 className="w-4 h-4" />
          Serviços Terceirizados
          <span className="px-1.5 py-0.5 text-[10px] font-bold uppercase bg-orange-200 text-orange-800 rounded">
            Cód. 81
          </span>
        </button>
      </div>

      {/* ============ CONTEÚDO DA ABA ATIVA ============ */}

      {/* -------- ABA: SERVIÇO PADRÃO -------- */}
      {abaAtiva === 'padrao' && (
        <div data-enter-group className="space-y-4">
          <div className="grid grid-cols-12 gap-3">
            <div className="col-span-12 md:col-span-5">
              <label className="block text-xs font-medium text-gray-700 mb-1">
                Código / Descrição *
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={codigoBusca}
                  onChange={e => setCodigoBusca(e.target.value)}
                  onKeyDown={e => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      handleBuscarCodigo(codigoBusca)
                    }
                    enterToNext(e)
                  }}
                  placeholder="Digite o código e pressione Enter..."
                  className="w-full pl-9 pr-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
                <FileText className="absolute left-3 top-2.5 w-4 h-4 text-gray-400" />
              </div>
            </div>
            <div className="col-span-4 md:col-span-2">
              <label className="block text-xs font-medium text-gray-700 mb-1">Qtd</label>
              <input
                type="number"
                value={qtdPadrao}
                onChange={e => setQtdPadrao(e.target.value)}
                onKeyDown={enterToNext}
                min="1"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
            <div className="col-span-4 md:col-span-2">
              <label className="block text-xs font-medium text-gray-700 mb-1">Unit. (R$)</label>
              <input
                type="text"
                value={valorUnitPadrao}
                onChange={e => setValorUnitPadrao(onlyDecimalChars(e.target.value))}
                onBlur={() => setValorUnitPadrao(formatCurrencyInput(parseCurrency(valorUnitPadrao)))}
                onKeyDown={enterToNext}
                placeholder="0,00"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
            <div className="col-span-4 md:col-span-3">
              <label className="block text-xs font-medium text-gray-700 mb-1">Subtotal</label>
              <div className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm font-bold text-gray-800 text-right">
                R$ {subtotalPadrao.toFixed(2).replace('.', ',')}
              </div>
            </div>
          </div>

          <button
            onClick={handleAdicionarPadrao}
            disabled={!podeAdicionarPadrao}
            className="w-full py-2.5 px-4 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg transition-colors flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Plus className="w-4 h-4" />
            Adicionar Item Padrão
          </button>
        </div>
      )}

      {/* -------- ABA: SERVIÇOS TERCEIRIZADOS -------- */}
      {abaAtiva === 'externo' && (
        <div data-enter-group className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Fornecedor *</label>
              <select
                value={fornecedor}
                onChange={e => handleMudarFornecedor(e.target.value)}
                onKeyDown={enterToNext}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
              >
                <option value="">Selecione o fornecedor...</option>
                {FORNECEDORES_ESPECIAL.map(f => (
                  <option key={f} value={f}>{f}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                Tipo de Serviço {fornecedor && <span className="text-gray-400">({fornecedor})</span>} *
              </label>
              <select
                value={tipoServico}
                onChange={e => handleMudarTipoServico(e.target.value)}
                onKeyDown={enterToNext}
                disabled={!fornecedor}
                className={`w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-orange-500 focus:border-orange-500 ${
                  fornecedor
                    ? 'border-gray-300 bg-white'
                    : 'border-gray-200 bg-gray-100 text-gray-400 cursor-not-allowed'
                }`}
              >
                <option value="">
                  {fornecedor ? 'Selecione o tipo...' : 'Escolha o fornecedor primeiro'}
                </option>
                {opcoesServico.map(op => (
                  <option key={op} value={op}>{op}</option>
                ))}
              </select>
            </div>
          </div>

          {isPersonalizadoExterno && (
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                Descrição do serviço personalizado *
              </label>
              <input
                type="text"
                value={descricao}
                onChange={e => setDescricao(e.target.value)}
                onKeyDown={enterToNext}
                placeholder="Ex: Cartões de visita laminados, 1000un, arte pronta"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
              />
            </div>
          )}

          {temSubopcoes ? (
            <div className="grid grid-cols-12 gap-3">
              <div className="col-span-12 md:col-span-5">
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  Opção de {tipoServico} *
                </label>
                <select
                  value={subopcaoServico}
                  onChange={e => handleMudarSubopcao(e.target.value)}
                  onKeyDown={enterToNext}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
                >
                  <option value="">Selecione a opção...</option>
                  {subopcoes.map(op => (
                    <option key={op} value={op}>{op}</option>
                  ))}
                </select>
              </div>
              <div className="col-span-4 md:col-span-2">
                <label className="block text-xs font-medium text-gray-700 mb-1">Qtd</label>
                <input
                  type="number"
                  value={qtdExterno}
                  onChange={e => setQtdExterno(e.target.value)}
                  onKeyDown={enterToNext}
                  min="1"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
                />
              </div>
              <div className="col-span-4 md:col-span-2">
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  Custo (R$) <span className="text-gray-400 font-normal">(opcional)</span>
                </label>
                <input
                  type="text"
                  value={custoFornecedor}
                  onChange={e => setCustoFornecedor(onlyDecimalChars(e.target.value))}
                  onBlur={() => setCustoFornecedor(formatCurrencyInput(parseCurrency(custoFornecedor)))}
                  onKeyDown={enterToNext}
                  placeholder="0,00"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
                />
              </div>
              <div className="col-span-4 md:col-span-3">
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  Preço Cliente (R$) *
                </label>
                <input
                  type="text"
                  value={precoCliente}
                  onChange={e => setPrecoCliente(onlyDecimalChars(e.target.value))}
                  onBlur={() => setPrecoCliente(formatCurrencyInput(parseCurrency(precoCliente)))}
                  onKeyDown={enterToNext}
                  placeholder="0,00"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
                />
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Quantidade</label>
                <input
                  type="number"
                  value={qtdExterno}
                  onChange={e => setQtdExterno(e.target.value)}
                  onKeyDown={enterToNext}
                  min="1"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  Custo Fornecedor (R$) <span className="text-gray-400 font-normal">(opcional)</span>
                </label>
                <input
                  type="text"
                  value={custoFornecedor}
                  onChange={e => setCustoFornecedor(onlyDecimalChars(e.target.value))}
                  onBlur={() => setCustoFornecedor(formatCurrencyInput(parseCurrency(custoFornecedor)))}
                  onKeyDown={enterToNext}
                  placeholder="0,00"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  Preço ao Cliente (R$) *
                </label>
                <input
                  type="text"
                  value={precoCliente}
                  onChange={e => setPrecoCliente(onlyDecimalChars(e.target.value))}
                  onBlur={() => setPrecoCliente(formatCurrencyInput(parseCurrency(precoCliente)))}
                  onKeyDown={enterToNext}
                  placeholder="0,00"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
                />
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="flex items-center justify-between bg-gray-50 border border-gray-200 rounded-lg px-4 py-3">
              <span className="text-sm text-gray-600">Subtotal:</span>
              <span className="text-lg font-bold text-gray-900">
                R$ {subtotalExterno.toFixed(2).replace('.', ',')}
              </span>
            </div>
            <div className="flex items-center justify-between bg-orange-50 border border-orange-200 rounded-lg px-4 py-3">
              <span className="text-sm text-gray-700">Margem estimada:</span>
              {temCusto ? (
                <span className={`text-sm font-bold ${margem >= 0 ? 'text-green-700' : 'text-red-700'}`}>
                  {margem >= 0 ? '+' : ''}R$ {margem.toFixed(2).replace('.', ',')} ({margemPercentual.toFixed(0)}%)
                </span>
              ) : (
                <span className="text-sm font-bold text-gray-400">— (sem custo informado)</span>
              )}
            </div>
          </div>

          <button
            onClick={handleAdicionarExterno}
            disabled={!podeAdicionarExterno}
            className="w-full py-2.5 px-4 bg-orange-600 hover:bg-orange-700 text-white text-sm font-medium rounded-lg transition-colors flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Package className="w-4 h-4" />
            Adicionar Serviço Terceirizado (Cód. 81)
          </button>
        </div>
      )}
    </div>
  )
}
