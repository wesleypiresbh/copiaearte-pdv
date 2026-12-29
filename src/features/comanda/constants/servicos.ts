import type { Categoria, ServicoConfig } from '../types'

export const ACABAMENTO_FORMATO_OPCOES: Record<string, string[]> = {
  Corte: ['Grafhtec', 'Manual'],
  Banner: ['Bastão', 'Canaleta', 'Ilhós'],
  Encadernação: ['Espiral', 'Capa Dura', 'Wire-O', 'Caneco'],
  Plastificação: ['Fosca', 'Brilhante'],
}

export const ACABAMENTO_TIPO_INPUT_LIVRE = ['Corte', 'Banner']
export const SERVICOS_DESCRICAO_UNICA = ['Serviço Externo']

/**
 * Fornecedores de serviços terceirizados (aba "Impr. Especial").
 * O atendente escolhe um e descreve o serviço.
 */
export const FORNECEDORES_ESPECIAL = [
  'Zap Gráfica',
  'Aster Gráfica',
  'Cooperativa Digital',
] as const

/**
 * Código fixo de serviço para todos os itens terceirizados.
 * Vai para `comanda_itens.codigo_servico` (relatório de caixa),
 * mas NÃO é impresso no recibo do cliente (PrintComanda).
 */
export const CODIGO_TERCEIRIZADO = 81

export const SERVICOS_CONFIG: Record<Categoria, ServicoConfig[]> = {
  impressao: [
    { nome: 'Cópia',             formatos: ['A4 Frente', 'A4 Frente Verso', 'A3 Frente', 'A3 Frente Verso'], gramaturas: ['75gr', '90gr', '120gr', 'Personalizado'],  opcoes: ['P&B', 'Cor'] },
    { nome: 'Impressão AP',      formatos: ['A4 Frente', 'A4 Frente Verso', 'A3 Frente', 'A3 Frente Verso'], gramaturas: ['75gr', '90gr', '120gr', 'Personalizado'], opcoes: ['P&B', 'Cor'] },
    { nome: 'Impres. Couchê',    formatos: ['A4 Frente', 'A4 Frente Verso', 'A3 Frente', 'A3 Frente Verso'], gramaturas: ['90gr', '115gr', '150gr', 'Personalizado'], opcoes: ['P&B', 'Cor'] },
    { nome: 'Impressão Vinil',   formatos: ['A4', 'A3', 'Personalizado'],                                      gramaturas: ['75gr', '90gr', 'Personalizado'],           opcoes: ['P&B', 'Cor'] },
    { nome: 'Impressão Adesivo', formatos: ['A4', 'A3', 'Personalizado'],                                      gramaturas: ['75gr', '90gr', 'Personalizado'],           opcoes: ['P&B', 'Cor'] },
  ],
  plotagem: [
    { nome: 'Plotagem AP',    formatos: ['A0', 'A1', 'A2', 'A3', 'Personalizado'], gramaturas: [], opcoes: ['P&B', 'COR', 'Mancha'] },
    { nome: 'Plotagem Gloss', formatos: ['A0', 'A1', 'A2', 'A3', 'Personalizado'], gramaturas: [], opcoes: ['P&B', 'COR', 'Mancha'] },
    { nome: 'Banner Lona',    formatos: ['90x200cm', '100x200cm', 'Personalizado'], gramaturas: [], opcoes: ['P&B', 'COR', 'Mancha'] },
  ],
  acabamento: [
    { nome: 'Encadernação',    formatos: [], gramaturas: [], opcoes: ['Tipo 01', 'Tipo 02', 'Tipo 03', 'Tipo 04'] },
    { nome: 'Plastificação',   formatos: [], gramaturas: [], opcoes: ['Tipo 01', 'Tipo 02', 'Tipo 03', 'Tipo 04'] },
    { nome: 'Corte',           formatos: [], gramaturas: [], opcoes: [] },
    { nome: 'Banner',          formatos: [], gramaturas: [], opcoes: [] },
    { nome: 'Serviço Externo', formatos: [], gramaturas: [], opcoes: [] },
  ],
  digital: [
    { nome: 'Scanner', formatos: ['A4', 'A3', 'Livro', 'Documento'], gramaturas: [], opcoes: ['P&B', 'Cor', 'Escala de Cinza'] },
  ],
  papelaria: [
    { nome: 'Caneta Bic trad. Preta',    formatos: [], gramaturas: [], opcoes: [] },
    { nome: 'Caneta Bic trad. Azul',     formatos: [], gramaturas: [], opcoes: [] },
    { nome: 'Caneta Bic trad. Vermelha', formatos: [], gramaturas: [], opcoes: [] },
  ],
  impressao_especial: [],
}

export const TABS: { key: Categoria; label: string }[] = [
  { key: 'impressao',          label: 'Impressão' },
  { key: 'plotagem',           label: 'Plotagem' },
  { key: 'acabamento',         label: 'Acabamento' },
  { key: 'digital',            label: 'Digital' },
  { key: 'papelaria',          label: 'Papelaria' },
  { key: 'impressao_especial', label: 'Impr. Especial' },
]
