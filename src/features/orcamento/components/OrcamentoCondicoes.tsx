import { Calendar } from 'lucide-react'
import { FORMAS_PAGAMENTO } from '../constants/orcamento'

interface Props {
  validade: string
  setValidade: (v: string) => void
  formaPagamento: string
  setFormaPagamento: (v: string) => void
  operadorNome?: string
}

export function OrcamentoCondicoes({
  validade,
  setValidade,
  formaPagamento,
  setFormaPagamento,
  operadorNome,
}: Props) {
  return (
    <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 space-y-4">
      <h2 className="text-sm font-semibold text-gray-900 uppercase tracking-wider flex items-center gap-2">
        <Calendar className="w-4 h-4" />
        Validade e Condições
      </h2>
      <div className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">Válido até</label>
          <input
            type="date"
            value={validade}
            onChange={e => setValidade(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">Forma de Pagamento</label>
          <select
            value={formaPagamento}
            onChange={e => setFormaPagamento(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          >
            {FORMAS_PAGAMENTO.map(fp => (
              <option key={fp} value={fp}>{fp}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">Atendente</label>
          <input
            type="text"
            value={operadorNome || 'Carregando...'}
            readOnly
            className="w-full px-3 py-2 bg-gray-100 border border-gray-300 rounded-lg text-sm text-gray-600 cursor-not-allowed"
          />
        </div>
      </div>
    </div>
  )
}
