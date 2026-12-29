import { useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { CODIGO_TERCEIRIZADO, FORNECEDORES_ESPECIAL } from '../constants/servicos'
import type { ItemEspecial, OnAddFn, OnKeyDownFn } from '../types'
import { formatCurrency, formatCurrencyInput, onlyDecimalChars, parseCurrency } from '../utils/format'
import { generateId } from '../utils/id'

interface Props {
  onAdd: OnAddFn
  onKeyDown: OnKeyDownFn
}

function calcMargem(custoStr: string, precoStr: string) {
  const custo = parseCurrency(custoStr)
  const preco = parseCurrency(precoStr)
  if (custo <= 0 || preco <= 0) return null
  const diff = preco - custo
  const pct = (diff / custo) * 100
  return { diff, pct, isPositive: diff > 0, isNegative: diff < 0 }
}

export function ImpressaoEspecialTab({ onAdd, onKeyDown }: Props) {
  const [itens, setItens] = useState<ItemEspecial[]>([])

  const handleAddLinha = () => {
    setItens(prev => [
      ...prev,
      {
        id: generateId(),
        fornecedor: '',
        descricao: '',
        quantidade: '1',
        custo: '0,00',
        precoCliente: '0,00',
      },
    ])
  }

  const handleUpdate = (id: string, campo: keyof ItemEspecial, valor: string) => {
    setItens(prev => prev.map(i => (i.id === id ? { ...i, [campo]: valor } : i)))
  }

  const handleAddToCarrinho = (item: ItemEspecial) => {
    onAdd({
      categoria: 'impressao_especial',
      servicoNome: item.descricao.trim(),
      fornecedor: item.fornecedor,
      quantidade: item.quantidade,
      valorTotal: item.precoCliente,
      valorUnitario: '0',
      custoFornecedor: item.custo,
      codigoServico: String(CODIGO_TERCEIRIZADO),
    })
    setItens(prev => prev.filter(i => i.id !== item.id))
  }

  const handleRemove = (id: string) => setItens(prev => prev.filter(i => i.id !== id))

  const itensValidos = itens.filter(i =>
    i.fornecedor !== '' &&
    i.descricao.trim() !== '' &&
    (parseInt(i.quantidade) || 0) > 0 &&
    parseCurrency(i.custo) > 0 &&
    parseCurrency(i.precoCliente) > 0
  )
  const totalCusto = itensValidos.reduce((acc, i) => acc + parseCurrency(i.custo), 0)
  const totalPreco = itensValidos.reduce((acc, i) => acc + parseCurrency(i.precoCliente), 0)
  const margemTotal = totalPreco - totalCusto
  const margemPct = totalCusto > 0 ? (margemTotal / totalCusto) * 100 : 0

  return (
    <div className="space-y-3">
      {itens.length === 0 && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8 text-center text-gray-400 text-sm">
          Nenhum serviço terceirizado adicionado. Clique no botão abaixo para começar.
        </div>
      )}

      {itens.map((item, idx) => (
        <CardEspecial
          key={item.id}
          numero={idx + 1}
          item={item}
          onUpdate={handleUpdate}
          onAdd={handleAddToCarrinho}
          onRemove={handleRemove}
          onKeyDown={onKeyDown}
        />
      ))}

      <button
        type="button"
        onClick={handleAddLinha}
        className="w-full border-2 border-dashed border-orange-300 hover:border-orange-400 hover:bg-orange-50 text-orange-600 font-medium rounded-lg py-3 flex items-center justify-center gap-2 transition-colors"
      >
        <Plus size={18} />
        Adicionar serviço terceirizado
      </button>

      {itensValidos.length > 0 && (
        <div className="bg-orange-50 rounded-lg border border-orange-200 p-4 flex flex-wrap justify-end gap-6 text-sm">
          <div>
            <span className="text-gray-600">Custo total: </span>
            <span className="font-bold text-gray-800">{formatCurrency(totalCusto)}</span>
          </div>
          <div>
            <span className="text-gray-600">Preço cliente: </span>
            <span className="font-bold text-gray-800">{formatCurrency(totalPreco)}</span>
          </div>
          <div>
            <span className="text-gray-600">Margem: </span>
            <span className={`font-bold ${margemTotal >= 0 ? 'text-green-600' : 'text-red-600'}`}>
              {formatCurrency(margemTotal)}
              <span className="ml-1 text-xs">
                ({margemPct > 0 ? '+' : ''}{margemPct.toFixed(0)}%)
              </span>
            </span>
          </div>
        </div>
      )}
    </div>
  )
}

function CardEspecial({
  numero,
  item,
  onUpdate,
  onAdd,
  onRemove,
  onKeyDown,
}: {
  numero: number
  item: ItemEspecial
  onUpdate: (id: string, campo: keyof ItemEspecial, valor: string) => void
  onAdd: (item: ItemEspecial) => void
  onRemove: (id: string) => void
  onKeyDown: OnKeyDownFn
}) {
  const qtd = parseInt(item.quantidade) || 0
  const custoNum = parseCurrency(item.custo)
  const precoNum = parseCurrency(item.precoCliente)
  const podeAdicionar =
    item.fornecedor !== '' &&
    item.descricao.trim() !== '' &&
    qtd > 0 &&
    custoNum > 0 &&
    precoNum > 0

  const margem = calcMargem(item.custo, item.precoCliente)

  return (
    <div
      data-enter-group
      className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 space-y-4"
    >
      {/* Cabeçalho: número + badge do código + remover */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-gray-400 uppercase tracking-wide">
            Serviço terceirizado #{numero}
          </span>
          <span
            className="bg-orange-100 text-orange-700 text-[11px] font-bold px-2 py-0.5 rounded-full border border-orange-200"
            title={`Código de serviço ${CODIGO_TERCEIRIZADO} — usado no relatório de caixa`}
          >
            Cód. {CODIGO_TERCEIRIZADO}
          </span>
        </div>
        <button
          type="button"
          onClick={() => onRemove(item.id)}
          className="bg-red-100 text-red-600 hover:bg-red-200 p-1.5 rounded-full"
          title="Remover serviço"
        >
          <Trash2 size={16} />
        </button>
      </div>

      {/* Fornecedor */}
      <div>
        <label className="block text-xs font-medium text-gray-600 mb-1">Fornecedor</label>
        <select
          value={item.fornecedor}
          onChange={e => onUpdate(item.id, 'fornecedor', e.target.value)}
          onKeyDown={onKeyDown}
          className="w-full md:w-72 px-3 py-2 border border-orange-300 bg-white rounded-md text-sm focus:ring-orange-400 focus:border-orange-400"
        >
          <option value="">Selecione o fornecedor...</option>
          {FORNECEDORES_ESPECIAL.map(f => (
            <option key={f} value={f}>{f}</option>
          ))}
        </select>
      </div>

      {/* Descrição — largura total, abaixo do fornecedor */}
      <div>
        <label className="block text-xs font-medium text-gray-600 mb-1">
          Descrição do serviço
        </label>
        <input
          type="text"
          value={item.descricao}
          onChange={e => onUpdate(item.id, 'descricao', e.target.value)}
          onKeyDown={onKeyDown}
          placeholder="Ex: Cartões de Visita Laminados 300gr, 200 unidades..."
          className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-orange-400 focus:border-orange-400"
        />
        <p className="text-[11px] text-gray-400 mt-1">
          O código {CODIGO_TERCEIRIZADO} é vinculado automaticamente ao item (não aparece no recibo do cliente).
        </p>
      </div>

      {/* Linha de valores: Quant. / Custo / Preço / Margem */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">Quant.</label>
          <input
            type="number"
            min="1"
            value={item.quantidade}
            onChange={e => onUpdate(item.id, 'quantidade', e.target.value)}
            onKeyDown={onKeyDown}
            className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm text-center"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">Custo total (R$)</label>
          <input
            type="text"
            inputMode="decimal"
            value={item.custo}
            onChange={e => onUpdate(item.id, 'custo', onlyDecimalChars(e.target.value))}
            onKeyDown={onKeyDown}
            onBlur={() => onUpdate(item.id, 'custo', formatCurrencyInput(parseCurrency(item.custo)))}
            className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm text-center"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">Preço cliente (R$)</label>
          <input
            type="text"
            inputMode="decimal"
            value={item.precoCliente}
            onChange={e => onUpdate(item.id, 'precoCliente', onlyDecimalChars(e.target.value))}
            onKeyDown={onKeyDown}
            onBlur={() => onUpdate(item.id, 'precoCliente', formatCurrencyInput(parseCurrency(item.precoCliente)))}
            className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm text-center"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">Margem</label>
          <div className="h-[38px] flex flex-col items-center justify-center rounded-md bg-gray-50 border border-gray-200">
            {margem ? (
              <>
                <span className={`font-bold text-sm leading-none ${margem.isPositive ? 'text-green-600' : margem.isNegative ? 'text-red-600' : 'text-gray-600'}`}>
                  {formatCurrency(margem.diff)}
                </span>
                <span className={`text-[10px] leading-none mt-0.5 ${margem.isPositive ? 'text-green-500' : margem.isNegative ? 'text-red-500' : 'text-gray-400'}`}>
                  {margem.pct > 0 ? '+' : ''}{margem.pct.toFixed(0)}%
                </span>
              </>
            ) : (
              <span className="text-gray-400 text-sm">—</span>
            )}
          </div>
        </div>
      </div>

      {/* Rodapé do card: adicionar */}
      <div className="flex justify-end pt-1">
        <button
          type="button"
          onClick={() => onAdd(item)}
          disabled={!podeAdicionar}
          className="bg-green-600 hover:bg-green-700 text-white font-bold text-sm px-5 py-2 rounded-md flex items-center gap-2 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
        >
          <Plus size={18} strokeWidth={3} />
          Adicionar à comanda
        </button>
      </div>
    </div>
  )
}
