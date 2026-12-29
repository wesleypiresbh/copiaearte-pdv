import { useRef, useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { PRECOS_FALLBACK } from '../constants/precos'
import { SERVICOS_CONFIG } from '../constants/servicos'
import { useLineItem } from '../hooks/useLineItem'
import type {
  ItemPapelariaPersonalizado,
  OnAddFn,
  OnKeyDownFn,
  ServicoConfig,
} from '../types'
import { formatCurrency, formatCurrencyInput, onlyDecimalChars, parseCurrency } from '../utils/format'
import { generateId } from '../utils/id'

interface Props {
  onAdd: OnAddFn
  onKeyDown: OnKeyDownFn
}

export function PapelariaTab({ onAdd, onKeyDown }: Props) {
  const [itensPersonalizados, setItensPersonalizados] = useState<ItemPapelariaPersonalizado[]>([])
  const tableRef = useRef<HTMLTableElement>(null)

  const handleAddPersonalizado = () => {
    const novo: ItemPapelariaPersonalizado = {
      id: generateId(),
      descricao: '',
      quantidade: '1',
      unitario: '0,00',
    }
    setItensPersonalizados(prev => [...prev, novo])
    setTimeout(() => {
      if (!tableRef.current) return
      const inputs = Array.from(tableRef.current.querySelectorAll<HTMLElement>('input:not([disabled])'))
      inputs[inputs.length - 1]?.focus()
    }, 50)
  }

  const handleUpdatePersonalizado = (id: string, campo: keyof ItemPapelariaPersonalizado, valor: string) => {
    setItensPersonalizados(prev =>
      prev.map(item => item.id === id ? { ...item, [campo]: valor } : item)
    )
  }

  const handleAddPersonalizadoToCarrinho = (item: ItemPapelariaPersonalizado) => {
    onAdd({
      categoria: 'papelaria',
      servicoNome: item.descricao,
      quantidade: item.quantidade,
      valorUnitario: item.unitario,
    })
    setItensPersonalizados(prev => prev.filter(i => i.id !== item.id))
  }

  const handleRemovePersonalizado = (id: string) => {
    setItensPersonalizados(prev => prev.filter(i => i.id !== id))
  }

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-x-auto">
      <table ref={tableRef} data-enter-group className="w-full text-sm text-left">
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
          {SERVICOS_CONFIG.papelaria.map(s => (
            <LinhaPapelaria key={s.nome} servico={s} onAdd={onAdd} onKeyDown={onKeyDown} />
          ))}
          {itensPersonalizados.map(item => (
            <LinhaPersonalizada
              key={item.id}
              item={item}
              onUpdate={handleUpdatePersonalizado}
              onAdd={handleAddPersonalizadoToCarrinho}
              onRemove={handleRemovePersonalizado}
              onKeyDown={onKeyDown}
            />
          ))}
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
        </tbody>
      </table>
    </div>
  )
}

function LinhaPapelaria({ servico, onAdd, onKeyDown }: { servico: ServicoConfig; onAdd: OnAddFn; onKeyDown: OnKeyDownFn }) {
  const precoBase = PRECOS_FALLBACK[servico.nome] ?? 0
  const { quantidade, setQuantidade, valorUnit, setValorUnit, total, podeAdicionar, resetValor, formatOnBlur } = useLineItem({ precoBase })

  const handleAddClick = () => {
    onAdd({
      categoria: 'papelaria',
      servicoNome: servico.nome,
      quantidade,
      valorUnitario: valorUnit,
    })
    resetValor()
  }

  return (
    <tr className="hover:bg-gray-50 transition-colors">
      <td className="p-3 font-medium text-gray-800">{servico.nome}</td>
      <td className="p-3">
        <input type="number" min="1" value={quantidade} onChange={e => setQuantidade(e.target.value)} onKeyDown={onKeyDown} className="w-full px-2 py-1 border border-gray-300 rounded text-sm text-center" />
      </td>
      <td className="p-3">
        <input type="text" value={valorUnit} onChange={e => setValorUnit(e.target.value.replace(/[^0-9,]/g, ''))} onKeyDown={onKeyDown} onBlur={formatOnBlur} className="w-full px-2 py-1 border border-gray-300 rounded text-sm text-center" />
      </td>
      <td className="p-3 text-center font-semibold text-gray-800">{formatCurrency(total)}</td>
      <td className="p-3 text-center">
        <button onClick={handleAddClick} disabled={!podeAdicionar} className="bg-blue-100 text-blue-600 hover:bg-blue-200 p-1.5 rounded-full disabled:opacity-30 disabled:cursor-not-allowed">
          <Plus size={16} />
        </button>
      </td>
    </tr>
  )
}

function LinhaPersonalizada({ item, onUpdate, onAdd, onRemove, onKeyDown }: {
  item: ItemPapelariaPersonalizado
  onUpdate: (id: string, campo: keyof ItemPapelariaPersonalizado, valor: string) => void
  onAdd: (item: ItemPapelariaPersonalizado) => void
  onRemove: (id: string) => void
  onKeyDown: OnKeyDownFn
}) {
  const qtd = parseInt(item.quantidade) || 0
  const unit = parseCurrency(item.unitario)
  const total = qtd * unit
  const podeAdicionar = item.descricao.trim() && qtd > 0 && unit > 0

  return (
    <tr className="hover:bg-yellow-50 transition-colors bg-yellow-50/30">
      <td className="p-3">
        <input type="text" value={item.descricao} onChange={e => onUpdate(item.id, 'descricao', e.target.value)} onKeyDown={onKeyDown} placeholder="Nome do produto..." className="w-full px-2 py-1 border border-gray-300 rounded text-sm" />
      </td>
      <td className="p-3">
        <input type="number" min="1" value={item.quantidade} onChange={e => onUpdate(item.id, 'quantidade', e.target.value)} onKeyDown={onKeyDown} className="w-full px-2 py-1 border border-gray-300 rounded text-sm text-center" />
      </td>
      <td className="p-3">
        <input type="text" value={item.unitario} onChange={e => onUpdate(item.id, 'unitario', onlyDecimalChars(e.target.value))} onKeyDown={onKeyDown} onBlur={() => onUpdate(item.id, 'unitario', formatCurrencyInput(parseCurrency(item.unitario)))} className="w-full px-2 py-1 border border-gray-300 rounded text-sm text-center" />
      </td>
      <td className="p-3 text-center font-semibold text-gray-800">{formatCurrency(total)}</td>
      <td className="p-3 text-center flex justify-center gap-1">
        <button onClick={() => onAdd(item)} disabled={!podeAdicionar} className="bg-green-100 text-green-600 hover:bg-green-200 p-1.5 rounded-full disabled:opacity-30 disabled:cursor-not-allowed" title="Adicionar ao carrinho">
          <Plus size={16} />
        </button>
        <button onClick={() => onRemove(item.id)} className="bg-red-100 text-red-600 hover:bg-red-200 p-1.5 rounded-full" title="Remover linha">
          <Trash2 size={16} />
        </button>
      </td>
    </tr>
  )
}
