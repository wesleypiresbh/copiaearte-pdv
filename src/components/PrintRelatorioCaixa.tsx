import { Printer, X } from 'lucide-react'

export interface CaixaSessaoPrint {
  id: string
  data: string
  valor_abertura: number
  valor_fechamento_informado?: number | null
  valor_fechamento_sistema?: number | null
  diferenca?: number | null
  status: 'aberto' | 'fechado'
  aberto_em: string
  fechado_em?: string | null
  observacao?: string | null
  operador_abertura?: { nome: string } | null
  operador_fechamento?: { nome: string } | null
}

export interface ItemRelatorioPrint {
  item_id: string
  comanda_id: string
  numero_comanda: number
  cliente: string
  pago_em?: string | null
  categoria: string
  servico_nome: string
  formato?: string | null
  gramatura?: string | null
  tipo_ou_cor?: string | null
  quantidade: number
  valor_unitario: number
  valor_total: number
  forma_pagamento?: string | null
  bandeira?: string | null
  codigo_servico: string
  titular_cartao: string
  operador_nome?: string | null
  fornecedor?: string | null
  custo_fornecedor?: number | null
}

interface PrintRelatorioCaixaProps {
  caixa: CaixaSessaoPrint
  itens: ItemRelatorioPrint[]
  onClose: () => void
}

export default function PrintRelatorioCaixa({ caixa, itens, onClose }: PrintRelatorioCaixaProps) {
  const handlePrint = () => window.print()

  const formatCurrency = (val: number) =>
    (Number(val) || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

  const formatDateTime = (date?: string | null) => {
    if (!date) return '-'
    return new Date(date).toLocaleString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  // Calcula o resumo por forma de pagamento a partir dos itens do caixa
  const calcularResumo = () => {
    const resumo = {
      dinheiro: 0,
      pix: 0,
      credito: 0,
      debito: 0,
      total: 0,
      comandas: new Set<string>(),
    }

    itens.forEach(item => {
      const valor = Number(item.valor_total) || 0
      resumo.total += valor
      resumo.comandas.add(item.comanda_id)

      const fp = String(item.forma_pagamento || '').toLowerCase()
      if (fp.includes('dinheiro')) resumo.dinheiro += valor
      else if (fp.includes('pix')) resumo.pix += valor
      else if (fp.includes('crédito') || fp.includes('credito') || fp.includes('créd')) resumo.credito += valor
      else if (fp.includes('débito') || fp.includes('debito') || fp.includes('deb')) resumo.debito += valor
    })

    return { ...resumo, qtdComandas: resumo.comandas.size }
  }

  const resumo = calcularResumo()
  const fundoTroco = Number(caixa.valor_abertura) || 0
  const saldoEsperadoDinheiro = fundoTroco + resumo.dinheiro
  const valorInformado = Number(caixa.valor_fechamento_informado ?? saldoEsperadoDinheiro) || 0
  const diferenca = caixa.status === 'fechado' && caixa.diferenca != null
    ? Number(caixa.diferenca)
    : valorInformado - saldoEsperadoDinheiro

  // Resumo de serviços terceirizados
  const terceirizados = itens.filter(i => i.fornecedor)
  const totalCustoFornecedor = terceirizados.reduce(
    (acc, i) => acc + (Number(i.custo_fornecedor) || 0),
    0
  )
  const totalVendaTerceirizados = terceirizados.reduce(
    (acc, i) => acc + (Number(i.valor_total) || 0),
    0
  )
  const margemTerceirizados = totalVendaTerceirizados - totalCustoFornecedor
  const margemTerceirizadosPct =
    totalCustoFornecedor > 0
      ? ((margemTerceirizados / totalCustoFornecedor) * 100).toFixed(1)
      : '0'

  const dataHoraGeracao = new Date().toLocaleString('pt-BR')

  return (
    <div className="fixed inset-0 bg-gray-500 bg-opacity-75 flex items-center justify-center p-4 z-[60] overflow-y-auto print:p-0 print:bg-white print:static print:block print:overflow-visible">
      <style>
        {`
          @media print {
            body * {
              visibility: hidden;
            }
            .print-relatorio-area, .print-relatorio-area * {
              visibility: visible;
            }
            .print-relatorio-area {
              position: absolute;
              left: 0;
              top: 0;
              width: 100%;
              padding: 0;
              margin: 0;
            }
            .no-print {
              display: none !important;
            }
            @page {
              margin: 0.6cm;
              size: A4 landscape;
            }
          }
        `}
      </style>

      <div className="bg-white rounded-lg shadow-xl w-full max-w-6xl overflow-hidden flex flex-col my-8 print:shadow-none print:w-full print:max-w-full print:my-0 print:rounded-none">

        {/* Barra do Modal (não imprime) */}
        <div className="bg-gray-100 p-4 border-b border-gray-200 flex justify-between items-center no-print">
          <h3 className="font-bold text-gray-800 flex items-center gap-2">
            <Printer size={20} /> Pré-visualização do Relatório de Caixa
          </h3>
          <div className="flex gap-3">
            <button
              onClick={handlePrint}
              className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md font-bold flex items-center gap-2 transition-colors"
            >
              <Printer size={18} /> Imprimir Relatório
            </button>
            <button onClick={onClose} className="text-gray-500 hover:text-gray-700 p-2">
              <X size={24} />
            </button>
          </div>
        </div>

        {/* ÁREA DE IMPRESSÃO */}
        <div className="p-8 print-relatorio-area text-black font-sans bg-white">

          {/* Cabeçalho */}
          <div className="text-center border-b-2 border-black pb-3 mb-4">
            <h1 className="text-xl font-bold uppercase">Cópia & Arte Soluções Gráficas Ltda.</h1>
            <p className="text-xs">(31) 3375-8777 | (31) 99379-0020 | copiaearte@copiaearte.com.br</p>
            <h2 className="text-lg font-bold mt-2 uppercase">
              Relatório de Caixa Diário — {caixa.status === 'fechado' ? 'FECHADO' : 'EM ABERTO (PRÉVIA)'}
            </h2>
          </div>

          {/* Dados da Sessão */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs mb-4 border border-gray-400 p-3 rounded">
            <div>
              <p><strong>Data:</strong> {caixa.aberto_em ? new Date(caixa.aberto_em).toLocaleDateString('pt-BR') : '-'}</p>
              <p><strong>Abertura:</strong> {formatDateTime(caixa.aberto_em)}</p>
              <p><strong>Operador Abertura:</strong> {caixa.operador_abertura?.nome || '-'}</p>
            </div>
            <div>
              <p><strong>Fechamento:</strong> {caixa.fechado_em ? formatDateTime(caixa.fechado_em) : 'Em aberto'}</p>
              <p><strong>Operador Fechamento:</strong> {caixa.operador_fechamento?.nome || '-'}</p>
              <p><strong>Caixa ID:</strong> {caixa.id.slice(0, 8)}</p>
            </div>
            <div>
              <p><strong>Fundo de Troco:</strong> {formatCurrency(fundoTroco)}</p>
              <p><strong>Vendas Dinheiro:</strong> {formatCurrency(resumo.dinheiro)}</p>
              <p><strong>Dinheiro Esperado:</strong> {formatCurrency(saldoEsperadoDinheiro)}</p>
            </div>
            <div>
              <p><strong>Dinheiro Informado:</strong> {formatCurrency(valorInformado)}</p>
              <p><strong>Diferença:</strong> {formatCurrency(diferenca)}</p>
              <p><strong>Total Vendido:</strong> {formatCurrency(resumo.total)} ({resumo.qtdComandas} comandas)</p>
            </div>
          </div>

          {/* Resumo por Forma de Pagamento */}
          <div className="grid grid-cols-4 gap-3 text-xs mb-4">
            <div className="border border-black p-2 text-center">
              <span className="block font-bold uppercase text-[10px]">Dinheiro</span>
              <span className="text-sm font-bold">{formatCurrency(resumo.dinheiro)}</span>
            </div>
            <div className="border border-black p-2 text-center">
              <span className="block font-bold uppercase text-[10px]">PIX</span>
              <span className="text-sm font-bold">{formatCurrency(resumo.pix)}</span>
            </div>
            <div className="border border-black p-2 text-center">
              <span className="block font-bold uppercase text-[10px]">Cartão Crédito</span>
              <span className="text-sm font-bold">{formatCurrency(resumo.credito)}</span>
            </div>
            <div className="border border-black p-2 text-center">
              <span className="block font-bold uppercase text-[10px]">Cartão Débito</span>
              <span className="text-sm font-bold">{formatCurrency(resumo.debito)}</span>
            </div>
          </div>

          {/* Observações */}
          {caixa.observacao && (
            <div className="text-xs mb-4 border border-gray-400 p-2">
              <strong>Observação do Caixa:</strong> {caixa.observacao}
            </div>
          )}

          {/* Tabela de Itens Vendidos */}
          <table className="w-full text-left border-collapse text-[11px] mb-6">
            <thead>
              <tr className="border-b-2 border-black bg-gray-100">
                <th className="py-1.5 px-1">Comanda</th>
                <th className="py-1.5 px-1">Cliente</th>
                <th className="py-1.5 px-1">Código</th>
                <th className="py-1.5 px-1">Serviço / Produto</th>
                <th className="py-1.5 px-1">Especificações</th>
                <th className="py-1.5 px-1 text-center">Qtd</th>
                <th className="py-1.5 px-1 text-right">Unit.</th>
                <th className="py-1.5 px-1 text-right">Total</th>
                <th className="py-1.5 px-1">Pagamento</th>
                <th className="py-1.5 px-1">Bandeira</th>
                <th className="py-1.5 px-1">Titular do Cartão</th>
                <th className="py-1.5 px-1">Operador</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-300">
              {itens.length === 0 ? (
                <tr>
                  <td colSpan={12} className="py-4 text-center text-gray-500">
                    Nenhum item vendido neste caixa.
                  </td>
                </tr>
              ) : (
                itens.map(item => (
                  <tr key={item.item_id}>
                    <td className="py-1 px-1 font-bold">
                      #{String(item.numero_comanda || 0).padStart(3, '0')}
                    </td>
                    <td className="py-1 px-1">{item.cliente}</td>
                    <td className="py-1 px-1 font-mono">{item.codigo_servico || '-'}</td>
                    <td className="py-1 px-1 font-bold">
                      {item.servico_nome}
                      {item.fornecedor && (
                        <div className="text-[9px] font-normal text-orange-700">
                          Fornecedor: {item.fornecedor}
                          {item.custo_fornecedor != null && ` • Custo: ${formatCurrency(item.custo_fornecedor)}`}
                        </div>
                      )}
                    </td>
                    <td className="py-1 px-1 text-[10px] text-gray-700">
                      {[item.formato, item.gramatura, item.tipo_ou_cor].filter(Boolean).join(' • ')}
                    </td>
                    <td className="py-1 px-1 text-center">{item.quantidade}</td>
                    <td className="py-1 px-1 text-right">{formatCurrency(item.valor_unitario)}</td>
                    <td className="py-1 px-1 text-right font-bold">{formatCurrency(item.valor_total)}</td>
                    <td className="py-1 px-1">{item.forma_pagamento || '-'}</td>
                    <td className="py-1 px-1">{item.bandeira || '-'}</td>
                    <td className="py-1 px-1">{item.titular_cartao || '-'}</td>
                    <td className="py-1 px-1">{item.operador_nome || '-'}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>

          {/* Resumo de Serviços Terceirizados */}
          {terceirizados.length > 0 && (
            <div className="mb-4 border border-orange-600 p-3 rounded text-xs">
              <h3 className="font-bold uppercase text-orange-700 mb-2">
                Resumo — Serviços Terceirizados
              </h3>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <strong>Custo fornecedores:</strong> {formatCurrency(totalCustoFornecedor)}
                </div>
                <div>
                  <strong>Venda cliente:</strong> {formatCurrency(totalVendaTerceirizados)}
                </div>
                <div>
                  <strong>Margem:</strong> {formatCurrency(margemTerceirizados)}
                  {totalCustoFornecedor > 0 && ` (${margemTerceirizadosPct}%)`}
                </div>
              </div>
            </div>
          )}

          {/* Assinaturas */}
          <div className="grid grid-cols-2 gap-12 mt-12 pt-4 text-xs text-center">
            <div className="border-t border-black pt-1">
              Operador / Caixa: {caixa.operador_fechamento?.nome || caixa.operador_abertura?.nome || '________________________'}
            </div>
            <div className="border-t border-black pt-1">
              Conferência / Gerência
            </div>
          </div>

          {/* Rodapé */}
          <div className="text-center text-[10px] text-gray-600 mt-6 pt-2 border-t border-dashed border-gray-400">
            Relatório gerado pelo sistema Cópia & Arte em {dataHoraGeracao}
          </div>

        </div>
      </div>
    </div>
  )
}
