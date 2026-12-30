import { User } from 'lucide-react'

interface Props {
  clienteNome: string
  setClienteNome: (v: string) => void
  clienteTelefone: string
  setClienteTelefone: (v: string) => void
  clienteEmail: string
  setClienteEmail: (v: string) => void
}

export function OrcamentoCliente({
  clienteNome,
  setClienteNome,
  clienteTelefone,
  setClienteTelefone,
  clienteEmail,
  setClienteEmail,
}: Props) {
  return (
    <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 space-y-4">
      <h2 className="text-sm font-semibold text-gray-900 uppercase tracking-wider flex items-center gap-2">
        <User className="w-4 h-4" />
        Dados do Cliente
      </h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="md:col-span-2">
          <label className="block text-xs font-medium text-gray-700 mb-1">
            Nome / Razão Social <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            value={clienteNome}
            onChange={e => setClienteNome(e.target.value)}
            placeholder="Ex: Empresa XYZ Ltda"
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">Telefone / WhatsApp</label>
          <input
            type="text"
            value={clienteTelefone}
            onChange={e => setClienteTelefone(e.target.value)}
            placeholder="(00) 00000-0000"
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">E-mail</label>
          <input
            type="email"
            value={clienteEmail}
            onChange={e => setClienteEmail(e.target.value)}
            placeholder="cliente@email.com"
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          />
        </div>
      </div>
    </div>
  )
}
