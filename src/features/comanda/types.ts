import type { KeyboardEvent } from 'react'

// ==========================================
// CATEGORIAS
// ==========================================
export type Categoria =
  | 'impressao'
  | 'plotagem'
  | 'acabamento'
  | 'digital'
  | 'papelaria'
  | 'impressao_especial'

export type CategoriaItem = Categoria | 'codigo'

// ==========================================
// CONFIGURAÇÃO DE SERVIÇO
// ==========================================
export interface ServicoConfig {
  nome: string
  formatos: string[]
  gramaturas: string[]
  opcoes: string[]
}

// ==========================================
// PRODUTO POR CÓDIGO
// ==========================================
export interface CodigoProduto {
  codigo: number
  descricao: string
  preco_base: number
}

// ==========================================
// ITENS DO CARRINHO
// ==========================================
export interface ItemCarrinho {
  id: string
  categoria: CategoriaItem
  nome: string
  formato: string
  gramatura: string
  tipoCor: string
  quantidade: number
  unitario: number
  total: number
  codigo_servico?: string
  /** Custo total pago ao fornecedor (só para impressao_especial) */
  custo_fornecedor?: number
  /** Nome do fornecedor terceirizado (só para impressao_especial) */
  fornecedor?: string
}

// ==========================================
// LINHAS TEMPORÁRIAS (antes de ir pro carrinho)
// ==========================================
export interface ItemPapelariaPersonalizado {
  id: string
  descricao: string
  quantidade: string
  unitario: string
}

export interface ItemEspecial {
  id: string
  fornecedor: string       // Zap Gráfica | Aster Gráfica | Cooperativa Digital
  descricao: string        // descrição do serviço (ex: Cartões de Visita Laminados)
  quantidade: string       // informacional
  custo: string            // custo TOTAL pago ao fornecedor (R$)
  precoCliente: string     // preço TOTAL cobrado do cliente (R$)
}

// ==========================================
// PREÇOS
// ==========================================
export type PrecosMap = Record<string, number>

// ==========================================
// CONTRATO DE ADIÇÃO DE ITEM
// ==========================================
export interface NovoItemInput {
  categoria: CategoriaItem
  servicoNome: string
  formato?: string
  gramatura?: string
  tipoCor?: string
  quantidade: string
  valorUnitario: string
  /**
   * Total explícito (usado por serviços terceirizados onde o atendente
   * digita o preço total, não o unitário). Quando informado, sobrescreve
   * o cálculo `quantidade × valorUnitario`.
   */
  valorTotal?: string
  /** Custo total do fornecedor (terceirizado) */
  custoFornecedor?: string
  /** Nome do fornecedor terceirizado */
  fornecedor?: string
  codigoServico?: string
}

// ==========================================
// CALLBACKS
// ==========================================
export type OnAddFn = (input: NovoItemInput) => void

export type OnKeyDownFn = (e: KeyboardEvent<HTMLElement>) => void
