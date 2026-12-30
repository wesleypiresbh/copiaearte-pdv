import { Package, Check, Send } from 'lucide-react'
import { formatCurrency, formatCurrencyInput, parseCurrency } from '../../comanda/utils/format'
import type { ResumoOrcamento } from '../types'

interface Props {
  resumo: ResumoOrcamento
  desconto: number
  setDesconto: (v: number) => void
  observacoes: string
  setObservacoes: (v: string) => void
  onAprovar: () => void
}

export function ResumoFinanceiro({
  resumo,
  desconto,
  setDesconto,
  observacoes,
  setObservacoes,
  onAprovar,
}: Props) {
  const handleDescontoChange = (value: string) => {
    // Formata para exibição mas mantém o valor numérico no estado
    const numValue = parseCurrency(value)
    setDesconto(numValue)
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Observações */}
      <div className="lg:col-span-2 bg-white p-6 rounded-xl shadow-sm border border-gray-200">
        <label className="block text-xs font-medium text-gray-700 mb-2 uppercase tracking-wider">
          Observações e Condições
        </label>
        <textarea
          value={observacoes}
          onChange={e => setObservacoes(e.target.value)}
          rows={4}
          placeholder="Ex: Prazo de 3 dias úteis após aprovação. Válido por 15 dias."
          className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm resize-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
        />
      </div>

      {/* Resumo Financeiro */}
      <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 space-y-4">
        <h3 className="text-sm font-semibold text-gray-900 uppercase tracking-wider">
          Resumo Financeiro
        </h3>

        <div className="space-y-3 text-sm">
          {resumo.qtdPadrao > 0 && (
            <div className="flex justify-between text-gray-600">
              <span>Serviços Padrão ({resumo.qtdPadrao} {resumo.qtdPadrao === 1 ? 'item' : 'itens'})</span>
              <span>{formatCurrency(resumo.subtotalPadrao)}</span>
            </div>
          )}

          {resumo.qtdTerceirizado > 0 && (
            <div className="bg-orange-50/60 border border-orange-200 rounded-lg p-3 space-y-2">
              <div className="flex items-center gap-2 text-orange-800 text-xs font-semibold uppercase mb-2">
                <Package className="w-3 h-3" />
                Serviços Terceirizados ({resumo.qtdTerceirizado} {resumo.qtdTerceirizado === 1 ? 'item' : 'itens'})
              </div>
              <div className="flex justify-between text-xs text-gray-700">
                <span>Preço ao Cliente:</span>
                <span className="font-medium">{formatCurrency(resumo.subtotalTerceirizado)}</span>
              </div>
              <div className="flex justify-between text-xs text-gray-700">
                <span>Custo Fornecedor:</span>
                <span className="font-medium text-orange-700">{formatCurrency(resumo.custoTerceirizado)}</span>
              </div>
              <div className="border-t border-orange-200 pt-2 flex justify-between text-xs">
                <span className="font-semibold text-gray-900">Margem:</span>
                <span className={`font-bold ${resumo.margemTerceirizado >= 0 ? 'text-green-700' : 'text-red-700'}`}>
                  {resumo.margemTerceirizado >= 0 ? '+' : ''}{formatCurrency(resumo.margemTerceirizado)} ({resumo.margemPercentual.toFixed(0)}%)
                </span>
              </div>
            </div>
          )}

          <div className="flex justify-between items-center text-gray-600">
            <span>Desconto</span>
            <div className="flex items-center gap-2">
              <span className="text-red-500">-</span>
              <input
                type="text"
                value={formatCurrencyInput(desconto)}
                onChange={e => handleDescontoChange(e.target.value)}
                className="w-24 px-2 py-1 text-right border border-gray-300 rounded text-xs focus:ring-1 focus:ring-blue-500"
              />
            </div>
          </div>

          <div className="border-t border-gray-200 pt-3 flex justify-between items-center">
            <span className="text-base font-bold text-gray-900">Total</span>
            <span className="text-2xl font-bold text-blue-700">{formatCurrency(resumo.total)}</span>
          </div>
        </div>

        <div className="pt-4 space-y-2">
          <button
            onClick={onAprovar}
            className="w-full py-2.5 px-4 bg-green-600 hover:bg-green-700 text-white text-sm font-medium rounded-lg transition-colors flex items-center justify-center gap-2 shadow-sm"
          >
            <Check className="w-4 h-4" />
            Aprovar e Converter em Comanda
          </button>
          <button
            disabled
            title="Disponível após salvar"
            className="w-full py-2.5 px-4 bg-white border border-gray-300 text-gray-700 text-sm font-medium rounded-lg hover:bg-gray-50 transition-colors flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Send className="w-4 h-4" />
            Enviar por WhatsApp / E-mail
          </button>
        </div>
      </div>
    </div>
  )
}
