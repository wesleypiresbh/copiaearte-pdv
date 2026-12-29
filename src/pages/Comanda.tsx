import { useState } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { ComandaHeader } from '../features/comanda/components/ComandaHeader'
import { CodigoProdutoBox } from '../features/comanda/components/CodigoProdutoBox'
import { ResumoPanel } from '../features/comanda/components/ResumoPanel'
import { TabsNav } from '../features/comanda/components/TabsNav'
import { useComandaForm } from '../features/comanda/hooks/useComandaForm'
import { useEnterToNext } from '../features/comanda/hooks/useEnterToNext'
import { AcabamentoTab } from '../features/comanda/tabs/AcabamentoTab'
import { ImpressaoEspecialTab } from '../features/comanda/tabs/ImpressaoEspecialTab'
import { ImpressaoTab } from '../features/comanda/tabs/ImpressaoTab'
import { PapelariaTab } from '../features/comanda/tabs/PapelariaTab'
import { SimplesTab } from '../features/comanda/tabs/SimplesTab'
import type { Categoria } from '../features/comanda/types'

export default function Comanda() {
  const { perfil } = useAuth()
  const {
    carrinho, cliente, setCliente, salvando,
    handleAddItem, handleRemoveItem,
    totalGeral, handleSalvarComanda,
  } = useComandaForm()

  const [activeTab, setActiveTab] = useState<Categoria>('impressao')
  const enterToNext = useEnterToNext()

  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      <ComandaHeader operadorNome={perfil?.nome} />

      <main className="max-w-6xl mx-auto px-4 mt-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <TabsNav active={activeTab} onChange={setActiveTab} />

          {activeTab === 'impressao' && <ImpressaoTab onAdd={handleAddItem} onKeyDown={enterToNext} />}
          {activeTab === 'plotagem' && <SimplesTab categoria="plotagem" rotuloTipo="Tipo" onAdd={handleAddItem} onKeyDown={enterToNext} />}
          {activeTab === 'acabamento' && <AcabamentoTab onAdd={handleAddItem} onKeyDown={enterToNext} />}
          {activeTab === 'digital' && <SimplesTab categoria="digital" rotuloTipo="COR" onAdd={handleAddItem} onKeyDown={enterToNext} />}
          {activeTab === 'papelaria' && <PapelariaTab onAdd={handleAddItem} onKeyDown={enterToNext} />}
          {activeTab === 'impressao_especial' && <ImpressaoEspecialTab onAdd={handleAddItem} onKeyDown={enterToNext} />}

          <CodigoProdutoBox onAdd={handleAddItem} />
        </div>

        <div className="lg:col-span-1">
          <ResumoPanel
            carrinho={carrinho}
            cliente={cliente}
            onClienteChange={setCliente}
            total={totalGeral}
            salvando={salvando}
            onRemoveItem={handleRemoveItem}
            onSalvar={handleSalvarComanda}
          />
        </div>
      </main>
    </div>
  )
}
