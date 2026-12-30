import { Trash2, Package } from 'lucide-react'
import { formatCurrency } from '../../comanda/utils/format'
import { CODIGO_TERCEIRIZADO } from '../constants/orcamento'
import type { ItemOrcamento } from '../types'

interface Props {
  itens: ItemOrcamento[]
  onRemove: (id: string) => void
}

export function TabelaItens({ itens, onRemove }: Props) {
  const qtdPadrao = itens.filter(i => i.codigo_servico !== String(CODIGO_TERCEIRIZADO)).length
  const qtdTerceirizado = itens.filter(i => i.codigo_servico === String(CODIGO_TERCEIRIZADO)).length

  return (
    <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-gray-900 uppercase tracking-wider flex items-center gap-2">
          <Package className="w-4 h-4" />
          Itens do Orçamento ({itens.length})
        </h2>
        {itens.length > 0 && (
          <div className="flex gap-2 text-xs">
            {qtdPadrao > 0 && (
              <span className="px-2 py-1 bg-gray-100 text-gray-700 rounded">
                {qtdPadrao} padrão
              </span>
            )}
            {qtdTerceirizado > 0 && (
              <span className="px-2 py-1 bg-orange-100 text-orange-800 rounded">
                {qtdTerceirizado} terceirizado
              </span>
            )}
          </div>
        )}
      </div>

      {itens.length === 0 ? (
        <div className="text-center py-12 text-gray-400">
          <Package className="w-12 h-12 mx-auto mb-3 opacity-30" />
          <p className="text-sm">Nenhum item adicionado ainda</p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-gray-200">
          <table className="w-full text-sm text-left">
            <thead className="bg-gray-100 text-gray-700 font-semibold uppercase text-xs">
              <tr>
                <th className="px-4 py-3 w-16">Cód.</th>
                <th className="px-4 py-3">Descrição</th>
                <th className="px-4 py-3 w-20 text-center">Qtd</th>
                <th className="px-4 py-3 w-32 text-right">Unit. (R$)</th>
                <th className="px-4 py-3 w-32 text-right">Total (R$)</th>
                <th className="px-4 py-3 w-16 text-center">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 bg-white">
              {itens.map(item => {
                const isTerceirizado = item.codigo_servico === String(CODIGO_TERCEIRIZADO)
                return (
                  <tr
                    key={item.id}
                    className={
                      isTerceirizado
                        ? 'bg-orange-50/30 hover:bg-orange-50/50 transition-colors border-l-4 border-l-orange-400'
                        : 'hover:bg-gray-50 transition-colors'
                    }
                  >
                    <td className={`px-4 py-3 font-mono ${isTerceirizado ? 'text-orange-700 font-bold' : 'text-gray-600'}`}>
                      {item.codigo_servico}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2 mb-1 flex-wrap">
                        <span className="font-medium text-gray-900">{item.descricao}</span>
                        {isTerceirizado && (
                          <span className="px-1.5 py-0.5 text-[10px] font-bold uppercase bg-orange-200 text-orange-800 rounded">
                            Terceirizado
                          </span>
                        )}
                      </div>
                      {isTerceirizado && item.fornecedor && (
                        <div className="text-xs text-gray-600">
                          <span className="font-semibold">Fornecedor:</span> {item.fornecedor}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-center">{item.quantidade}</td>
                    <td className="px-4 py-3 text-right">{formatCurrency(item.valor_unitario).replace('R$', '').trim()}</td>
                    <td className="px-4 py-3 text-right font-medium">{formatCurrency(item.valor_total).replace('R$', '').trim()}</td>
                    <td className="px-4 py-3 text-center">
                      <button
                        onClick={() => onRemove(item.id)}
                        className="text-red-500 hover:text-red-700 hover:bg-red-50 p-1.5 rounded-md transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
