import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../../../lib/supabase'
import { useAuth } from '../../../contexts/AuthContext'
import type { ItemOrcamento, NovoItemOrcamentoInput } from '../types'
import { generateId } from '../../comanda/utils/id'
import { parseCurrency } from '../../comanda/utils/format'
import { calcularResumo } from '../utils/calculos'
import { useNumeroOrcamento } from './useNumeroOrcamento'

export function useOrcamentoForm() {
  const { session } = useAuth()
  const navigate = useNavigate()
  const { numero, loading: loadingNumero } = useNumeroOrcamento()

  const [itens, setItens] = useState<ItemOrcamento[]>([])
  const [clienteNome, setClienteNome] = useState('')
  const [clienteTelefone, setClienteTelefone] = useState('')
  const [clienteEmail, setClienteEmail] = useState('')
  const [validade, setValidade] = useState('')
  const [formaPagamento, setFormaPagamento] = useState('PIX')
  const [observacoes, setObservacoes] = useState('')
  const [desconto, setDesconto] = useState(0)
  const [salvando, setSalvando] = useState(false)

  const handleAddItem = (input: NovoItemOrcamentoInput) => {
    const qtd = parseInt(input.quantidade) || 0
    if (qtd <= 0) return

    // Quando `valorTotal` é informado (terceirizado), ele sobrescreve o cálculo
    // qtd × unitário. O unitário é derivado (total / qtd) para manter consistência.
    const total = input.valor_total
      ? parseCurrency(input.valor_total)
      : qtd * parseCurrency(input.valor_unitario)

    if (total < 0) return

    const unit = input.valor_total
      ? total / qtd
      : parseCurrency(input.valor_unitario)

    const novo: ItemOrcamento = {
      id: generateId(),
      ordem: itens.length + 1,
      codigo_servico: input.codigo_servico,
      descricao: input.descricao,
      quantidade: qtd,
      valor_unitario: unit,
      valor_total: total,
      fornecedor: input.fornecedor,
      custo_fornecedor: input.custo_fornecedor
        ? parseCurrency(input.custo_fornecedor)
        : undefined,
    }

    setItens(prev => [...prev, novo])
  }

  const handleRemoveItem = (id: string) => {
    setItens(prev => prev.filter(i => i.id !== id))
  }

  const resumo = calcularResumo(itens, desconto)

  const handleSalvarOrcamento = async () => {
    if (!clienteNome.trim()) return alert('Por favor, preencha o nome do cliente.')
    if (itens.length === 0) return alert('Adicione pelo menos um item ao orçamento.')
    if (!session?.user?.id) return alert('Erro de autenticação. Faça login novamente.')
    if (!numero || numero.includes('ERRO')) return alert('Erro ao gerar número do orçamento. Tente novamente.')

    setSalvando(true)

    try {
      const dataEmissao = new Date().toISOString().split('T')[0]
      const dataValidade = validade || new Date(Date.now() + 15 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]

      const { data: orcamentoData, error: orcamentoError } = await supabase
        .from('orcamentos')
        .insert({
          numero,
          cliente_nome: clienteNome,
          cliente_telefone: clienteTelefone,
          cliente_email: clienteEmail,
          data_emissao: dataEmissao,
          validade: dataValidade,
          forma_pagamento: formaPagamento,
          subtotal: resumo.subtotalPadrao + resumo.subtotalTerceirizado,
          desconto,
          total: resumo.total,
          observacoes,
          status: 'rascunho',
          atendente_id: session.user.id,
        })
        .select()
        .single()

      if (orcamentoError) throw orcamentoError

      const itensParaInserir = itens.map(item => ({
        orcamento_id: orcamentoData.id,
        ordem: item.ordem,
        codigo_servico: item.codigo_servico,
        descricao: item.descricao,
        quantidade: item.quantidade,
        valor_unitario: item.valor_unitario,
        valor_total: item.valor_total,
        fornecedor: item.fornecedor ?? null,
        custo_fornecedor: item.custo_fornecedor ?? null,
      }))

      const { error: itensError } = await supabase.from('orcamento_itens').insert(itensParaInserir)
      if (itensError) throw itensError

      alert('Orçamento salvo com sucesso!')
      navigate('/')
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err)
      console.error(err)
      alert('Erro ao salvar orçamento: ' + message)
    } finally {
      setSalvando(false)
    }
  }

  return {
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
  }
}
