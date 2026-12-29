import { useRef, useState } from 'react'
import { Hash, Search, Plus } from 'lucide-react'
import { supabase } from '../../../lib/supabase'
import { useCodigosProdutos } from '../hooks/useCodigosProdutos'
import type { CodigoProduto, OnAddFn } from '../types'
import { formatCurrency, formatCurrencyInput, onlyDecimalChars, onlyDigits, parseCurrency } from '../utils/format'

export function CodigoProdutoBox({ onAdd }: { onAdd: OnAddFn }) {
  const codigosProdutos = useCodigosProdutos()
  const codigoInputRef = useRef<HTMLInputElement>(null)
  const descricaoInputRef = useRef<HTMLInputElement>(null)
  const quantidadeInputRef = useRef<HTMLInputElement>(null)
  const valorUnitInputRef = useRef<HTMLInputElement>(null)

  const [codigoInput, setCodigoInput] = useState('')
  const [codigoEncontrado, setCodigoEncontrado] = useState<CodigoProduto | null>(null)
  const [codigoNaoEncontrado, setCodigoNaoEncontrado] = useState(false)
  const [codigoDescricao, setCodigoDescricao] = useState('')
  const [codigoQuantidade, setCodigoQuantidade] = useState('1')
  const [codigoValorUnit, setCodigoValorUnit] = useState('0,00')

  const handleBuscarCodigo = async () => {
    const codNum = parseInt(codigoInput, 10)
    if (!codNum) {
      setCodigoNaoEncontrado(true)
      setCodigoEncontrado(null)
      codigoInputRef.current?.focus()
      return
    }

    let encontrado = codigosProdutos.find(c => Number(c.codigo) === codNum)

    if (!encontrado) {
      const { data } = await supabase
        .from('codigos_produtos')
        .select('codigo, descricao, preco_base')
        .eq('codigo', codNum)
        .order('codigo', { ascending: true })
        .limit(1)

      if (data && data.length > 0) encontrado = data[0] as CodigoProduto
    }

    if (encontrado) {
      setCodigoEncontrado(encontrado)
      setCodigoNaoEncontrado(false)
      setCodigoDescricao(encontrado.descricao)
      setCodigoValorUnit(formatCurrencyInput(Number(encontrado.preco_base || 0)))
      setCodigoQuantidade('1')
      setTimeout(() => {
        descricaoInputRef.current?.focus()
        descricaoInputRef.current?.select()
      }, 50)
    } else {
      setCodigoEncontrado(null)
      setCodigoNaoEncontrado(true)
      codigoInputRef.current?.focus()
    }
  }

  const handleAdicionarPorCodigo = () => {
    if (!codigoEncontrado) return

    const qtd = parseInt(codigoQuantidade) || 0
    if (qtd <= 0) {
      quantidadeInputRef.current?.focus()
      return alert('Informe uma quantidade válida.')
    }
    if (!codigoDescricao.trim()) {
      descricaoInputRef.current?.focus()
      return alert('Informe a descrição do produto.')
    }

    onAdd({
      categoria: 'codigo',
      servicoNome: codigoDescricao.trim(),
      quantidade: codigoQuantidade,
      valorUnitario: codigoValorUnit,
      codigoServico: String(codigoEncontrado.codigo),
    })

    setCodigoInput('')
    setCodigoEncontrado(null)
    setCodigoNaoEncontrado(false)
    setCodigoDescricao('')
    setCodigoQuantidade('1')
    setCodigoValorUnit('0,00')
    setTimeout(() => codigoInputRef.current?.focus(), 50)
  }

  const totalPreview =
    (parseInt(codigoQuantidade) || 0) * parseCurrency(codigoValorUnit)

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="font-bold text-gray-800 flex items-center gap-2">
          <Hash size={18} className="text-indigo-600" />
          Adicionar por Código do Produto
        </h3>
        <span className="text-xs text-gray-400">Tabela oficial de códigos (1 a 99)</span>
      </div>

      <div className="flex flex-wrap gap-2 items-end">
        <div className="w-28">
          <label className="block text-xs font-medium text-gray-600 mb-1">Código</label>
          <input
            ref={codigoInputRef}
            type="text"
            inputMode="numeric"
            value={codigoInput}
            onChange={e => setCodigoInput(onlyDigits(e.target.value))}
            onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); handleBuscarCodigo() } }}
            placeholder="Ex: 44"
            className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm text-center font-bold"
          />
        </div>
        <button
          type="button"
          onClick={handleBuscarCodigo}
          className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-md text-sm font-bold flex items-center gap-1"
        >
          <Search size={16} /> Buscar
        </button>
      </div>

      {codigoNaoEncontrado && (
        <p className="text-xs text-red-600 font-medium">Código não encontrado na tabela de produtos.</p>
      )}

      {codigoEncontrado && (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-2 items-end bg-indigo-50/50 p-3 rounded-md border border-indigo-100">
          <div className="md:col-span-5">
            <label className="block text-xs font-medium text-gray-600 mb-1">Descrição</label>
            <input
              ref={descricaoInputRef}
              type="text"
              value={codigoDescricao}
              onChange={e => setCodigoDescricao(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); quantidadeInputRef.current?.focus(); quantidadeInputRef.current?.select() } }}
              className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-medium text-gray-600 mb-1">Quantidade</label>
            <input
              ref={quantidadeInputRef}
              type="number"
              min="1"
              value={codigoQuantidade}
              onChange={e => setCodigoQuantidade(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); valorUnitInputRef.current?.focus(); valorUnitInputRef.current?.select() } }}
              className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm text-center"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-medium text-gray-600 mb-1">Preço Unit. (R$)</label>
            <input
              ref={valorUnitInputRef}
              type="text"
              inputMode="decimal"
              value={codigoValorUnit}
              onChange={e => setCodigoValorUnit(onlyDecimalChars(e.target.value))}
              onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); handleAdicionarPorCodigo() } }}
              onBlur={() => setCodigoValorUnit(formatCurrencyInput(parseCurrency(codigoValorUnit)))}
              className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm text-center"
            />
          </div>
          <div className="md:col-span-2 text-right">
            <label className="block text-xs font-medium text-gray-600 mb-1">Total</label>
            <span className="font-bold text-gray-800 text-sm block py-1.5">{formatCurrency(totalPreview)}</span>
          </div>
          <div className="md:col-span-1 flex justify-end">
            <button
              type="button"
              onClick={handleAdicionarPorCodigo}
              title="Adicionar item"
              className="w-10 h-10 bg-green-600 hover:bg-green-700 text-white rounded-lg flex items-center justify-center shadow-md transition-colors"
            >
              <Plus size={24} strokeWidth={3} />
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
