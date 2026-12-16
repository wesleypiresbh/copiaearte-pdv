import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { Printer, X } from 'lucide-react'

interface PrintProps {
  comandaId: string
  onClose: () => void
}

export default function PrintComanda({ comandaId, onClose }: PrintProps) {
  const [loading, setLoading] = useState(true)
  const [comanda, setComanda] = useState<any>(null)
  const [itens, setItens] = useState<any[]>([])

  useEffect(() => {
    async function fetchData() {
      try {
        const { data: cmdData, error: cmdError } = await supabase
          .from('comandas')
          .select('*, profiles(nome)')
          .eq('id', comandaId)
          .single()

        if (cmdError) throw cmdError

        const { data: itensData, error: itensError } = await supabase
          .from('comanda_itens')
          .select('*')
          .eq('comanda_id', comandaId)

        if (itensError) throw itensError

        setComanda(cmdData)
        setItens(itensData || [])
      } catch (err) {
        console.error('Erro ao carregar dados da impressão:', err)
        alert('Erro ao carregar os dados da comanda para impressão.')
      } finally {
        setLoading(false)
      }
    }

    if (comandaId) fetchData()
  }, [comandaId])

  const handlePrint = () => {
    window.print()
  }

  const formatCurrency = (val: number) =>
    (Number(val) || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

  const formatDate = (date: string) => {
    if (!date) return '-'
    return new Date(date).toLocaleDateString('pt-BR')
  }

  const formatDateTime = (date: string) => {
    if (!date) return '-'
    return new Date(date).toLocaleString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  if (loading) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 no-print">
        <div className="bg-white p-8 rounded-lg shadow-xl font-medium text-gray-700">
          Carregando dados para impressão...
        </div>
      </div>
    )
  }

  if (!comanda) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 no-print">
        <div className="bg-white p-6 rounded-lg shadow-xl space-y-4 text-center">
          <p className="text-red-600 font-bold">Comanda não encontrada.</p>
          <button onClick={onClose} className="px-4 py-2 bg-gray-200 rounded-md">
            Fechar
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="fixed inset-0 bg-gray-500 bg-opacity-75 flex items-center justify-center p-4 z-50 overflow-y-auto print:p-0 print:bg-white print:static print:block print:overflow-visible">
      
      <style>
        {`
          @media print {
            body * {
              visibility: hidden;
            }
            .print-area, .print-area * {
              visibility: visible;
            }
            .print-area {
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
              margin: 0.8cm;
              size: A4;
            }
          }
        `}
      </style>

      <div className="bg-white rounded-lg shadow-xl w-full max-w-3xl overflow-hidden flex flex-col my-8 print:shadow-none print:w-full print:max-w-full print:my-0 print:rounded-none">
        
        {/* Cabeçalho do Modal (não imprime) */}
        <div className="bg-gray-100 p-4 border-b border-gray-200 flex justify-between items-center no-print">
          <h3 className="font-bold text-gray-800 flex items-center gap-2">
            <Printer size={20} /> Pré-visualização do Cupom
          </h3>
          <div className="flex gap-3">
            <button
              onClick={handlePrint}
              className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md font-bold flex items-center gap-2 transition-colors"
            >
              <Printer size={18} /> Imprimir Agora
            </button>
            <button onClick={onClose} className="text-gray-500 hover:text-gray-700 p-2">
              <X size={24} />
            </button>
          </div>
        </div>

        {/* ÁREA DE IMPRESSÃO */}
        <div className="p-8 print-area text-black font-sans">
          
          <div className="text-center border-b-2 border-black pb-4 mb-4">
            <h1 className="text-2xl font-bold uppercase">Cópia & Arte Soluções Gráficas Ltda.</h1>
            <p className="text-sm mt-1">(31) 3375-8777 | (31) 99379-0020</p>
            <p className="text-sm">copiaearte@copiaearte.com.br</p>
          </div>

          <div className="flex justify-between items-start mb-6 text-sm">
            <div className="space-y-1">
              <p><strong>Data:</strong> {formatDateTime(comanda.created_at)}</p>
              <p><strong>Cliente:</strong> {comanda.cliente}</p>
              <p><strong>Operador:</strong> {comanda.profiles?.nome || 'Não informado'}</p>
            </div>
            <div className="text-right">
              <p className="text-xl font-bold border-2 border-black px-3 py-1 rounded">
                COMANDA #{String(comanda.numero || 0).padStart(3, '0')}
              </p>
              {comanda.status === 'paga' && (
                <p className="mt-2 font-bold uppercase border border-black px-2 py-1 inline-block">
                  PAGO - {comanda.forma_pagamento || 'Não informado'}
                </p>
              )}
            </div>
          </div>

          <table className="w-full text-left border-collapse text-sm mb-6">
            <thead>
              <tr className="border-b-2 border-black">
                <th className="py-2">Serviço / Descrição</th>
                <th className="py-2 text-center w-16">Qtd</th>
                <th className="py-2 text-right w-24">Unit.</th>
                <th className="py-2 text-right w-28">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-300">
              {itens.map(item => (
                <tr key={item.id}>
                  <td className="py-2">
                    <span className="font-bold">{item.servico_nome}</span>
                    <div className="text-xs text-gray-700">
                      {[item.formato, item.gramatura, item.tipo_ou_cor].filter(Boolean).join(' • ')}
                    </div>
                  </td>
                  <td className="py-2 text-center">{item.quantidade}</td>
                  <td className="py-2 text-right">{formatCurrency(item.valor_unitario)}</td>
                  <td className="py-2 text-right font-bold">{formatCurrency(item.valor_total)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="flex justify-end border-t-2 border-black pt-4 mb-8">
            <div className="text-right">
              <p className="text-sm uppercase font-bold">Valor Total</p>
              <p className="text-3xl font-bold">{formatCurrency(comanda.total)}</p>
            </div>
          </div>

          <div className="text-center text-xs mt-12 pt-4 border-t border-dashed border-gray-400">
            <p>Obrigado pela preferência!</p>
            <p>Comanda gerada pelo sistema Cópia & Arte em {formatDate(comanda.created_at)}.</p>
          </div>

        </div>
      </div>
    </div>
  )
}
