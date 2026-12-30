// Status do orçamento
export type StatusOrcamento = 'rascunho' | 'aprovado' | 'convertido' | 'cancelado';

// Um item do orçamento — unificado (padrão + terceirizado)
export interface ItemOrcamento {
  id: string;                      // crypto.randomUUID()
  ordem: number;                   // ordem de exibição
  codigo_servico: string;          // "104", "305", "81" (terceirizado)
  descricao: string;               // nome do serviço ou descrição livre
  quantidade: number;
  valor_unitario: number;
  valor_total: number;             // quantidade × unitário (ou sobrescrito em terceirizados)

  // Campos opcionais — só existem quando codigo_servico === '81'
  fornecedor?: string;             // ex: "Zap Gráfica"
  custo_fornecedor?: number;       // custo total pago ao fornecedor
}

// Input para adicionar um novo item (vem do formulário)
export interface NovoItemOrcamentoInput {
  codigo_servico: string;
  descricao: string;
  quantidade: string;
  valor_unitario: string;
  valor_total?: string;            // sobrescreve qtd × unitário (terceirizados)
  fornecedor?: string;
  custo_fornecedor?: string;
}

// Orçamento completo (espelha a tabela do Supabase)
export interface Orcamento {
  id?: string;
  numero: string;                  // "ORC-2026-00142"
  cliente_nome: string;
  cliente_telefone: string;
  cliente_email: string;
  data_emissao: string;            // ISO date
  validade: string;                // ISO date
  forma_pagamento: string;
  subtotal: number;
  desconto: number;
  total: number;
  observacoes: string;
  status: StatusOrcamento;
  atendente_id: string;
  itens: ItemOrcamento[];
}

// Resultado do resumo financeiro (usado no ResumoFinanceiro.tsx)
export interface ResumoOrcamento {
  subtotalPadrao: number;          // soma dos itens padrão
  qtdPadrao: number;
  subtotalTerceirizado: number;    // soma dos itens cód. 81 (preço cliente)
  qtdTerceirizado: number;
  custoTerceirizado: number;       // soma dos custos fornecedor
  margemTerceirizado: number;      // subtotal - custo
  margemPercentual: number;        // (margem / custo) × 100
  desconto: number;
  total: number;
}
