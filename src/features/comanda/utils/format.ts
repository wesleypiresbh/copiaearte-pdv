export const formatCurrency = (value: number): string =>
  value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

export const parseCurrency = (raw: string): number =>
  Number(raw.replace(',', '.')) || 0

export const formatCurrencyInput = (value: number): string =>
  value.toFixed(2).replace('.', ',')

export const onlyDigits = (v: string): string => v.replace(/\D/g, '')
export const onlyDecimalChars = (v: string): string => v.replace(/[^0-9,]/g, '')
