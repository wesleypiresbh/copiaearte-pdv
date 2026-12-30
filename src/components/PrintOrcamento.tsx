import { useEffect } from 'react'
import { X, Printer } from 'lucide-react'
import { formatCurrency } from '../features/comanda/utils/format'
import type { StatusOrcamento } from '../features/orcamento/types'
import { STATUS_ORCAMENTO } from '../features/orcamento/constants/orcamento'

interface OrcamentoParaImprimir {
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
}

interface ItemParaImprimir {
  id: string
  codigo_servico: string
  descricao: string
  quantidade: number
  valor_unitario: number
  valor_total: number
  fornecedor?: string | null
  custo_fornecedor?: number | null
}

interface Props {
  orcamento: OrcamentoParaImprimir
  itens: ItemParaImprimir[]
  onClose: () => void
}

export default function PrintOrcamento({ orcamento, itens, onClose }: Props) {
  const statusInfo = STATUS_ORCAMENTO.find(s => s.value === orcamento.status) || STATUS_ORCAMENTO[0]

  const formatarData = (data: string) => {
    if (!data) return '-'
    return new Date(data).toLocaleDateString('pt-BR')
  }

  useEffect(() => {
    // Abre o diálogo de impressão automaticamente após renderizar
    const timer = setTimeout(() => {
      window.print()
    }, 300)
    return () => clearTimeout(timer)
  }, [])

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50 overflow-y-auto">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-4xl my-8 print:my-0 print:shadow-none print:rounded-none">
        {/* Barra de ações (oculta na impressão) */}
        <div className="bg-gray-50 p-4 border-b border-gray-200 flex justify-between items-center print:hidden">
          <h3 className="font-bold text-gray-800 flex items-center gap-2">
            <Printer className="text-blue-600" size={20} />
            Pré-visualização de Impressão
          </h3>
          <div className="flex gap-2">
            <button
              onClick={() => window.print()}
              className="px-4 py-2 bg-blue-600 text-white rounded-md font-medium hover:bg-blue-700 flex items-center gap-2"
            >
              <Printer size={16} /> Imprimir
            </button>
            <button
              onClick={onClose}
              className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 font-medium hover:bg-gray-100 flex items-center gap-2"
            >
              <X size={16} /> Fechar
            </button>
          </div>
        </div>

        {/* Conteúdo imprimível */}
        <div className="p-8 print:p-4 bg-white">
          {/* Cabeçalho da empresa */}
          <div className="border-b-2 border-gray-800 pb-4 mb-6">
            <div className="flex justify-between items-start">
              <div>
                <h1 className="text-2xl font-bold text-gray-900">CÓPIA & ARTE</h1>
                <p className="text-sm text-gray-600">Soluções Gráficas</p>
                <p className="text-xs text-gray-500 mt-2">
                  Orçamento nº <strong>{orcamento.numero}</strong>
                </p>
              </div>
              <div className="text-right">
                <span className={`inline-block px-3 py-1 text-xs font-semibold rounded-full border ${statusInfo.color}`}>
                  {statusInfo.label}
                </span>
              </div>
            </div>
          </div>

          {/* Dados do orçamento e cliente */}
          <div className="grid grid-cols-2 gap-6 mb-6">
            <div>
              <h2 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Cliente</h2>
              <p className="text-base font-semibold text-gray-900">{orcamento.cliente_nome || '—'}</p>
              {orcamento.cliente_telefone && (
                <p className="text-sm text-gray-600">{orcamento.cliente_telefone}</p>
              )}
              {orcamento.cliente_email && (
                <p className="text-sm text-gray-600">{orcamento.cliente_email}</p>
              )}
            </div>
            <div className="text-right">
              <h2 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Validade e Pagamento</h2>
              <p className="text-sm text-gray-700">
                <span className="text-gray-500">Emissão:</span> {formatarData(orcamento.data_emissao)}
              </p>
              <p className="text-sm text-gray-700">
                <span className="text-gray-500">Válido até:</span> {formatarData(orcamento.validade)}
              </p>
              <p className="text-sm text-gray-700">
                <span className="text-gray-500">Pagamento:</span> {orcamento.forma_pagamento || '—'}
              </p>
            </div>
          </div>

          {/* Tabela de itens */}
          <div className="mb-6">
            <h2 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-3">Itens do Orçamento</h2>
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="border-b-2 border-gray-800">
                  <th className="text-left py-2 px-2 text-xs font-bold text-gray-700 w-12">Item</th>
                  <th className="text-left py-2 px-2 text-xs font-bold text-gray-700">Descrição</th>
                  <th className="text-center py-2 px-2 text-xs font-bold text-gray-700 w-16">Qtd</th>
                  <th className="text-right py-2 px-2 text-xs font-bold text-gray-700 w-24">Unit. (R$)</th>
                  <th className="text-right py-2 px-2 text-xs font-bold text-gray-700 w-28">Total (R$)</th>
                </tr>
              </thead>
              <tbody>
                {itens.map((item, idx) => {
                  // Para terceirizados: omitir fornecedor e mostrar apenas descrição + preço ao cliente
                  // NÃO mostrar "Terceirizado", fornecedor, custo ou margem
                  return (
                    <tr key={item.id} className="border-b border-gray-200">
                      <td className="py-2 px-2 text-gray-600 font-mono text-xs">{idx + 1}</td>
                      <td className="py-2 px-2">
                        <div className="font-medium text-gray-900">{item.descricao}</div>
                      </td>
                      <td className="py-2 px-2 text-center text-gray-700">{item.quantidade}</td>
                      <td className="py-2 px-2 text-right text-gray-700">
                        {formatCurrency(item.valor_unitario)}
                      </td>
                      <td className="py-2 px-2 text-right font-semibold text-gray-900">
                        {formatCurrency(item.valor_total)}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          {/* Totais */}
          <div className="flex justify-end mb-6">
            <div className="w-64 space-y-2">
              <div className="flex justify-between text-sm text-gray-600">
                <span>Subtotal:</span>
                <span>{formatCurrency(orcamento.subtotal)}</span>
              </div>
              {orcamento.desconto > 0 && (
                <div className="flex justify-between text-sm text-red-600">
                  <span>Desconto:</span>
                  <span>- {formatCurrency(orcamento.desconto)}</span>
                </div>
              )}
              <div className="flex justify-between text-lg font-bold text-gray-900 border-t-2 border-gray-800 pt-2">
                <span>Total:</span>
                <span>{formatCurrency(orcamento.total)}</span>
              </div>
            </div>
          </div>

          {/* Observações */}
          {orcamento.observacoes && (
            <div className="mb-6">
              <h2 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Observações</h2>
              <p className="text-sm text-gray-700 bg-gray-50 p-3 rounded border border-gray-200 whitespace-pre-wrap">
                {orcamento.observacoes}
              </p>
            </div>
          )}

          {/* Rodapé */}
          <div className="border-t border-gray-300 pt-4 mt-8 text-center">
            <p className="text-xs text-gray-500">
              Este orçamento é válido até a data indicada acima.
            </p>
            <p className="text-xs text-gray-500 mt-1">
              Cópia & Arte Soluções Gráficas • Obrigado pela preferência!
            </p>
          </div>
        </div>
      </div>

      {/* CSS de impressão (injetado via style tag) */}
      <style>{`
        @media print {
          @page {
            size: A4;
            margin: 15mm;
          }
          body * {
            visibility: hidden;
          }
          .fixed.inset-0,
          .fixed.inset-0 * {
            visibility: visible;
          }
          .fixed.inset-0 {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
            background: white !important;
          }
          .print\\:hidden {
            display: none !important;
          }
          .print\\:my-0 {
            margin-top: 0 !important;
            margin-bottom: 0 !important;
          }
          .print\\:shadow-none {
            box-shadow: none !important;
          }
          .print\\:rounded-none {
            border-radius: 0 !important;
          }
          .print\\:p-4 {
            padding: 1rem !important;
          }
        }
      `}</style>
    </div>
  )
}
