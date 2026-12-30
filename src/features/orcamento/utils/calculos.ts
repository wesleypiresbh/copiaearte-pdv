import type { ItemOrcamento, ResumoOrcamento } from '../types'
import { CODIGO_TERCEIRIZADO } from '../constants/orcamento'

/**
 * Calcula o resumo financeiro do orçamento, separando itens padrão e terceirizados.
 */
export function calcularResumo(itens: ItemOrcamento[], desconto: number): ResumoOrcamento {
  const padrao = itens.filter(i => i.codigo_servico !== String(CODIGO_TERCEIRIZADO))
  const terceirizado = itens.filter(i => i.codigo_servico === String(CODIGO_TERCEIRIZADO))

  const subtotalPadrao = padrao.reduce((acc, i) => acc + i.valor_total, 0)
  const subtotalTerceirizado = terceirizado.reduce((acc, i) => acc + i.valor_total, 0)
  const custoTerceirizado = terceirizado.reduce((acc, i) => acc + (i.custo_fornecedor ?? 0), 0)
  const margemTerceirizado = subtotalTerceirizado - custoTerceirizado
  const margemPercentual = custoTerceirizado > 0 ? (margemTerceirizado / custoTerceirizado) * 100 : 0

  const total = subtotalPadrao + subtotalTerceirizado - desconto

  return {
    subtotalPadrao,
    qtdPadrao: padrao.length,
    subtotalTerceirizado,
    qtdTerceirizado: terceirizado.length,
    custoTerceirizado,
    margemTerceirizado,
    margemPercentual,
    desconto,
    total,
  }
}

/**
 * Gera o número do orçamento no formato ORC-AAAA-NNNNN
 */
export function gerarNumeroOrcamento(ano: number, sequencia: number): string {
  return `ORC-${ano}-${String(sequencia).padStart(5, '0')}`
}
