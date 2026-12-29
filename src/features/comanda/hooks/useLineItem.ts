import { useState } from 'react'
import { formatCurrencyInput, parseCurrency } from '../utils/format'

interface Options {
  precoBase: number
  initialQuantidade?: string
}

export function useLineItem({ precoBase, initialQuantidade = '1' }: Options) {
  const [quantidade, setQuantidade] = useState(initialQuantidade)
  const [valorUnit, setValorUnit] = useState(formatCurrencyInput(precoBase))

  const qtdNum = parseInt(quantidade) || 0
  const unitNum = parseCurrency(valorUnit)
  const total = qtdNum * unitNum
  const podeAdicionar = qtdNum > 0 && unitNum > 0

  const resetValor = () => {
    setQuantidade(initialQuantidade)
    setValorUnit(formatCurrencyInput(precoBase))
  }

  const formatOnBlur = () => {
    setValorUnit(formatCurrencyInput(parseCurrency(valorUnit)))
  }

  return {
    quantidade, setQuantidade,
    valorUnit, setValorUnit,
    qtdNum, unitNum, total, podeAdicionar,
    resetValor, formatOnBlur,
  }
}
