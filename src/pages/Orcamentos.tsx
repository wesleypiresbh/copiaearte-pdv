import { useAuth } from '../contexts/AuthContext'
import { OrcamentoHeader } from '../features/orcamento/components/OrcamentoHeader'
import { OrcamentoCliente } from '../features/orcamento/components/OrcamentoCliente'
import { OrcamentoCondicoes } from '../features/orcamento/components/OrcamentoCondicoes'
import { FormAdicaoItem } from '../features/orcamento/components/FormAdicaoItem'
import { TabelaItens } from '../features/orcamento/components/TabelaItens'
import { ResumoFinanceiro } from '../features/orcamento/components/ResumoFinanceiro'
import { useOrcamentoForm } from '../features/orcamento/hooks/useOrcamentoForm'

export default function Orcamentos() {
  const { perfil } = useAuth()
  const {
    numero,
    loadingNumero,
    itens,
    clienteNome,
    setClienteNome,
    clienteTelefone,
    setClienteTelefone,
    clienteEmail,
    setClienteEmail,
    validade,
    setValidade,
    formaPagamento,
    setFormaPagamento,
    observacoes,
    setObservacoes,
    desconto,
    setDesconto,
    salvando,
    resumo,
    handleAddItem,
    handleRemoveItem,
    handleSalvarOrcamento,
  } = useOrcamentoForm()

  if (loadingNumero) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-gray-500">Carregando...</div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      <OrcamentoHeader
        numero={numero}
        status="rascunho"
        salvando={salvando}
        onSalvar={handleSalvarOrcamento}
        operadorNome={perfil?.nome}
      />

      <main className="max-w-7xl mx-auto px-4 mt-6 space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <OrcamentoCliente
              clienteNome={clienteNome}
              setClienteNome={setClienteNome}
              clienteTelefone={clienteTelefone}
              setClienteTelefone={setClienteTelefone}
              clienteEmail={clienteEmail}
              setClienteEmail={setClienteEmail}
            />
          </div>
          <div className="lg:col-span-1">
            <OrcamentoCondicoes
              validade={validade}
              setValidade={setValidade}
              formaPagamento={formaPagamento}
              setFormaPagamento={setFormaPagamento}
              operadorNome={perfil?.nome}
            />
          </div>
        </div>

        <FormAdicaoItem onAdd={handleAddItem} />

        <TabelaItens itens={itens} onRemove={handleRemoveItem} />

        <ResumoFinanceiro
          resumo={resumo}
          desconto={desconto}
          setDesconto={setDesconto}
          observacoes={observacoes}
          setObservacoes={setObservacoes}
          onAprovar={() => alert('Funcionalidade de conversão em comanda será implementada na próxima etapa.')}
        />
      </main>
    </div>
  )
}
