import type { StatusOrcamento } from '../types'

// Reutiliza fornecedores e código da Comanda (fonte única da verdade)
export { FORNECEDORES_ESPECIAL, CODIGO_TERCEIRIZADO } from '../../comanda/constants/servicos'

/**
 * Menu de serviços por fornecedor terceirizado.
 * Ao escolher o fornecedor, o atendente seleciona o tipo de serviço.
 * "Personalizado" libera o campo de descrição livre.
 */
export const SERVICOS_FORNECEDOR: Record<string, string[]> = {
  'Zap Gráfica': [
    'Cartões',
    'Panfletos',
    'Banner Lona',
    'Cartazes',
    'Personalizado',
  ],
  'Aster Gráfica': [
    'Cartões',
    'Panfletos',
    'Banner Lona',
    'Cartazes',
    'Personalizado',
  ],
  'Cooperativa Digital': [
    'Cartões',
    'Panfletos',
    'Banner Lona',
    'Cartazes',
    'Personalizado',
  ],
}

/**
 * Subopções para tipos de serviço específicos.
 * Quando o usuário seleciona um tipo que tem subopções,
 * um terceiro select aparece com essas opções.
 * "Personalizado" sempre libera o campo de descrição livre.
 */
export const SUBOPCOES_SERVICO: Record<string, string[]> = {
  'Cartões': [
    'Apergaminhado 240g — Sem verniz',
    'Reciclato 240g — Sem verniz',
    'Couchê 250g — Hot stamping; laminação fosca frente e verso',
    'Couchê 250g — Laminação brilho frente',
    'Couchê 250g — Laminação fosca frente e verso',
    'Couchê 250g — Laminação soft touch frente e verso',
    'Personalizado',
  ],
}

/** Opção que libera campo de texto livre (convenção do projeto) */
export const OPCAO_PERSONALIZADO = 'Personalizado'

// Status do orçamento
export const STATUS_ORCAMENTO: { value: StatusOrcamento; label: string; color: string }[] = [
  { value: 'rascunho',   label: 'Rascunho',   color: 'bg-yellow-100 text-yellow-800 border-yellow-200' },
  { value: 'aprovado',   label: 'Aprovado',   color: 'bg-green-100 text-green-800 border-green-200' },
  { value: 'convertido', label: 'Convertido', color: 'bg-blue-100 text-blue-800 border-blue-200' },
  { value: 'cancelado',  label: 'Cancelado',  color: 'bg-red-100 text-red-800 border-red-200' },
]

// Formas de pagamento
export const FORMAS_PAGAMENTO = [
  'PIX',
  'Cartão de Crédito',
  'Cartão de Débito',
  'Dinheiro',
  'A Faturar (Boleto)',
] as const

// Validade padrão (dias)
export const VALIDADE_PADRAO_DIAS = 15
