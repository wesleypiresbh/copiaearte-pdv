import { useNavigate } from 'react-router-dom'
import { ArrowLeft, FileText, Save, Download } from 'lucide-react'
import { STATUS_ORCAMENTO } from '../constants/orcamento'
import type { StatusOrcamento } from '../types'

interface Props {
  numero: string
  status: StatusOrcamento
  salvando: boolean
  onSalvar: () => void
  operadorNome?: string
}

export function OrcamentoHeader({ numero, status, salvando, onSalvar, operadorNome }: Props) {
  const navigate = useNavigate()
  const statusInfo = STATUS_ORCAMENTO.find(s => s.value === status) || STATUS_ORCAMENTO[0]

  return (
    <header className="bg-white border-b border-gray-200 sticky top-0 z-10 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 py-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          {/* Esquerda: Voltar + Título */}
          <div className="flex items-center gap-3 flex-wrap">
            <button
              onClick={() => navigate('/orcamentos-lista')}
              className="flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-gray-600 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
              title="Voltar para Orçamentos Salvos"
            >
              <ArrowLeft className="w-4 h-4" />
              Voltar
            </button>
            <div className="flex items-center gap-2">
              <FileText className="w-6 h-6 text-blue-600" />
              <h1 className="text-2xl font-bold text-gray-900">Novo Orçamento</h1>
            </div>
            <span className={`px-3 py-1 text-xs font-semibold rounded-full border ${statusInfo.color}`}>
              {statusInfo.label}
            </span>
          </div>

          {/* Direita: Ações */}
          <div className="flex items-center gap-3 flex-wrap">
            <p className="text-sm text-gray-500 hidden md:block">
              {numero} {operadorNome ? `• Atendente: ${operadorNome}` : ''}
            </p>
            <button
              className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50"
              disabled
              title="Disponível após salvar"
            >
              <Download className="w-4 h-4" />
              Exportar PDF
            </button>
            <button
              onClick={onSalvar}
              disabled={salvando}
              className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Save className="w-4 h-4" />
              {salvando ? 'Salvando...' : 'Salvar Orçamento'}
            </button>
          </div>
        </div>
      </div>
    </header>
  )
}
