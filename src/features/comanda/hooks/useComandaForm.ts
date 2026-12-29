import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../../../lib/supabase'
import { useAuth } from '../../../contexts/AuthContext'
import type { ItemCarrinho, NovoItemInput } from '../types'
import { generateId } from '../utils/id'
import { parseCurrency } from '../utils/format'

export function useComandaForm() {
  const { session } = useAuth()
  const navigate = useNavigate()

  const [carrinho, setCarrinho] = useState<ItemCarrinho[]>([])
  const [cliente, setCliente] = useState('')
  const [salvando, setSalvando] = useState(false)

  const handleAddItem = (input: NovoItemInput) => {
    const qtd = parseInt(input.quantidade) || 0
    if (qtd <= 0) return

    // Quando `valorTotal` é informado (terceirizado), ele sobrescreve o cálculo
    // qtd × unitário. O unitário é derivado (total / qtd) para manter
    // consistência com as demais categorias (qtd × unit = total).
    const total = input.valorTotal
      ? parseCurrency(input.valorTotal)
      : qtd * parseCurrency(input.valorUnitario)

    if (total < 0) return

    const unit = input.valorTotal
      ? total / qtd
      : parseCurrency(input.valorUnitario)

    const novo: ItemCarrinho = {
      id: generateId(),
      categoria: input.categoria,
      nome: input.servicoNome || 'Papelaria',
      formato: input.formato ?? '',
      gramatura: input.gramatura ?? '',
      tipoCor: input.tipoCor ?? '',
      quantidade: qtd,
      unitario: unit,
      total,
      codigo_servico: input.codigoServico,
      custo_fornecedor: input.custoFornecedor
        ? parseCurrency(input.custoFornecedor)
        : undefined,
      fornecedor: input.fornecedor,
    }
    setCarrinho(prev => [...prev, novo])
  }

  const handleRemoveItem = (id: string) => {
    setCarrinho(prev => prev.filter(i => i.id !== id))
  }

  const totalGeral = carrinho.reduce((acc, i) => acc + i.total, 0)

  const handleSalvarComanda = async () => {
    if (!cliente.trim()) return alert('Por favor, preencha o nome do cliente.')
    if (carrinho.length === 0) return alert('Adicione pelo menos um item à comanda.')
    if (!session?.user?.id) return alert('Erro de autenticação. Faça login novamente.')

    setSalvando(true)
    try {
      const { data: comandaData, error: comandaError } = await supabase
        .from('comandas')
        .insert({ cliente, operador_id: session.user.id, total: totalGeral, status: 'aberta' })
        .select()
        .single()

      if (comandaError) throw comandaError

      const itens = carrinho.map(item => ({
        comanda_id: comandaData.id,
        categoria: item.categoria,
        servico_nome: item.nome,
        formato: item.formato,
        gramatura: item.gramatura,
        tipo_ou_cor: item.tipoCor,
        quantidade: item.quantidade,
        valor_unitario: item.unitario,
        valor_total: item.total,
        codigo_servico: item.codigo_servico ?? null,
        custo_fornecedor: item.custo_fornecedor ?? null,
        fornecedor: item.fornecedor ?? null,
      }))

      const { error: itensError } = await supabase.from('comanda_itens').insert(itens)
      if (itensError) throw itensError

      alert('Comanda salva com sucesso!')
      navigate('/')
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err)
      console.error(err)
      alert('Erro ao salvar comanda: ' + message)
    } finally {
      setSalvando(false)
    }
  }

  return {
    carrinho, cliente, setCliente, salvando,
    handleAddItem, handleRemoveItem,
    totalGeral, handleSalvarComanda,
  }
}
