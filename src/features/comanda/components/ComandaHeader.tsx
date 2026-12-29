import { Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'

export function ComandaHeader({ operadorNome }: { operadorNome?: string }) {
  return (
    <header className="bg-white border-b border-gray-200 sticky top-0 z-10">
      <div className="max-w-6xl mx-auto px-4 py-3 flex justify-between items-center">
        <Link to="/" className="inline-flex items-center gap-2 text-gray-600 hover:text-blue-600 font-medium">
          <ArrowLeft size={18} /> Voltar
        </Link>
        <div className="text-center">
          <h1 className="text-xl font-bold text-gray-800">Nova Comanda</h1>
          <p className="text-xs text-gray-500">Operador: {operadorNome}</p>
        </div>
        <div className="w-20" />
      </div>
    </header>
  )
}
