import { Trash2, Save } from 'lucide-react'
import type { ItemCarrinho } from '../types'
import { formatCurrency } from '../utils/format'

interface Props {
  carrinho: ItemCarrinho[]
  cliente: string
  onClienteChange: (v: string) => void
  total: number
  salvando: boolean
  onRemoveItem: (id: string) => void
  onSalvar: () => void
}

export function ResumoPanel({ carrinho, cliente, onClienteChange, total, salvando, onRemoveItem, onSalvar }: Props) {
  return (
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
                <button onClick={() => onRemoveItem(item.id)} className="text-red-500 hover:text-red-700 mt-1">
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
            onChange={e => onClienteChange(e.target.value)}
            placeholder="Nome do cliente"
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
          />
        </div>
        <div className="flex justify-between items-center py-2 border-t border-gray-200">
          <span className="text-gray-600 font-medium">Total:</span>
          <span className="text-2xl font-bold text-red-600">{formatCurrency(total)}</span>
        </div>
        <button
          onClick={onSalvar}
          disabled={salvando}
          className="w-full flex justify-center items-center gap-2 py-3 px-4 bg-green-600 hover:bg-green-700 text-white font-bold rounded-md transition-colors disabled:opacity-50"
        >
          <Save size={18} />
          {salvando ? 'Salvando...' : 'Salvar Comanda'}
        </button>
      </div>
    </div>
  )
}
