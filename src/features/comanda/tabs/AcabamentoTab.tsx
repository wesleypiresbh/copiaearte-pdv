import { useState } from 'react'
import { Plus } from 'lucide-react'
import { PRECOS_FALLBACK } from '../constants/precos'
import {
  ACABAMENTO_FORMATO_OPCOES,
  ACABAMENTO_TIPO_INPUT_LIVRE,
  SERVICOS_CONFIG,
  SERVICOS_DESCRICAO_UNICA,
} from '../constants/servicos'
import { useLineItem } from '../hooks/useLineItem'
import type { OnAddFn, OnKeyDownFn, ServicoConfig } from '../types'
import { formatCurrencyInput, onlyDecimalChars, parseCurrency } from '../utils/format'

interface Props {
  onAdd: OnAddFn
  onKeyDown: OnKeyDownFn
}

export function AcabamentoTab({ onAdd, onKeyDown }: Props) {
  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-x-auto">
      <table data-enter-group className="w-full text-sm text-left">
        <thead className="bg-gray-50 text-gray-600 font-medium border-b border-gray-200">
          <tr>
            <th className="p-3">Serviço</th>
            <th className="p-3 w-40">Formato</th>
            <th className="p-3 w-32">TIPO</th>
            <th className="p-3 w-20">Qtd</th>
            <th className="p-3 w-24">Unit.</th>
            <th className="p-3 w-16 text-center">Add</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {SERVICOS_CONFIG.acabamento.map(s => {
            if (SERVICOS_DESCRICAO_UNICA.includes(s.nome)) {
              return <LinhaServicoExterno key={s.nome} onAdd={onAdd} onKeyDown={onKeyDown} />
            }
            return <LinhaAcabamento key={s.nome} servico={s} onAdd={onAdd} onKeyDown={onKeyDown} />
          })}
        </tbody>
      </table>
    </div>
  )
}

function LinhaAcabamento({ servico, onAdd, onKeyDown }: { servico: ServicoConfig; onAdd: OnAddFn; onKeyDown: OnKeyDownFn }) {
  const opcoesFormato = ACABAMENTO_FORMATO_OPCOES[servico.nome] || []
  const temOpcoesFormato = opcoesFormato.length > 0
  const tipoInputLivre = ACABAMENTO_TIPO_INPUT_LIVRE.includes(servico.nome)

  const [formato, setFormato] = useState(temOpcoesFormato ? opcoesFormato[0] : '')
  const [medidaFormato, setMedidaFormato] = useState('')
  const [tipoCor, setTipoCor] = useState(servico.opcoes[0] || '')
  const [medidaTipoCor, setMedidaTipoCor] = useState('')

  const precoBase = PRECOS_FALLBACK[servico.nome] ?? 0
  const { quantidade, setQuantidade, valorUnit, setValorUnit, resetValor, formatOnBlur } = useLineItem({ precoBase })

  const handleAddClick = () => {
    if (temOpcoesFormato) {
      if (formato === '__outro__' && !medidaFormato.trim()) return alert('Preencha a opção de acabamento (Formato).')
    } else if (!medidaFormato.trim()) {
      return alert('Preencha a opção de acabamento (Formato).')
    }
    if (tipoInputLivre && !medidaTipoCor.trim()) return alert('Preencha o TIPO.')

    const formatoFinal = temOpcoesFormato
      ? (formato === '__outro__' ? medidaFormato.trim() : formato)
      : medidaFormato.trim()
    const tipoCorFinal = tipoInputLivre ? medidaTipoCor : tipoCor

    onAdd({
      categoria: 'acabamento',
      servicoNome: servico.nome,
      formato: formatoFinal,
      tipoCor: tipoCorFinal,
      quantidade,
      valorUnitario: valorUnit,
    })

    resetValor()
    setMedidaFormato('')
    setMedidaTipoCor('')
    setFormato(temOpcoesFormato ? opcoesFormato[0] : '')
    if (!tipoInputLivre) setTipoCor(servico.opcoes[0] || '')
  }

  return (
    <tr className="hover:bg-gray-50 transition-colors">
      <td className="p-3 font-medium text-gray-800">{servico.nome}</td>
      <td className="p-3">
        {temOpcoesFormato ? (
          <div className="space-y-1">
            <select value={formato} onChange={e => setFormato(e.target.value)} onKeyDown={onKeyDown} className="w-full px-2 py-1 border border-gray-300 rounded text-sm">
              {opcoesFormato.map(f => <option key={f} value={f}>{f}</option>)}
              <option value="__outro__">Outro…</option>
            </select>
            {formato === '__outro__' && (
              <input type="text" value={medidaFormato} onChange={e => setMedidaFormato(e.target.value)} onKeyDown={onKeyDown} placeholder="Digite a opção..." className="w-full px-2 py-1 border border-blue-400 bg-blue-50 rounded text-sm" />
            )}
          </div>
        ) : (
          <input type="text" value={medidaFormato} onChange={e => setMedidaFormato(e.target.value)} onKeyDown={onKeyDown} placeholder="Digite a opção..." className="w-full px-2 py-1 border border-gray-300 rounded text-sm" />
        )}
      </td>
      <td className="p-3">
        {tipoInputLivre ? (
          <input type="text" value={medidaTipoCor} onChange={e => setMedidaTipoCor(e.target.value)} onKeyDown={onKeyDown} placeholder="Ex: Prata, Dourado..." className="w-full px-2 py-1 border border-gray-300 rounded text-sm" />
        ) : (
          <select value={tipoCor} onChange={e => setTipoCor(e.target.value)} onKeyDown={onKeyDown} className="w-full px-2 py-1 border border-gray-300 rounded text-sm">
            {servico.opcoes.map(o => <option key={o} value={o}>{o}</option>)}
          </select>
        )}
      </td>
      <td className="p-3">
        <input type="number" min="1" value={quantidade} onChange={e => setQuantidade(e.target.value)} onKeyDown={onKeyDown} className="w-full px-2 py-1 border border-gray-300 rounded text-sm text-center" />
      </td>
      <td className="p-3">
        <input type="text" value={valorUnit} onChange={e => setValorUnit(e.target.value.replace(/[^0-9,]/g, ''))} onKeyDown={onKeyDown} onBlur={formatOnBlur} className="w-full px-2 py-1 border border-gray-300 rounded text-sm text-center" />
      </td>
      <td className="p-3 text-center">
        <button onClick={handleAddClick} className="bg-blue-100 text-blue-600 hover:bg-blue-200 p-1.5 rounded-full">
          <Plus size={16} />
        </button>
      </td>
    </tr>
  )
}

function LinhaServicoExterno({ onAdd, onKeyDown }: { onAdd: OnAddFn; onKeyDown: OnKeyDownFn }) {
  const precoBase = PRECOS_FALLBACK['Serviço Externo'] ?? 0
  const [descricao, setDescricao] = useState('')
  const [valorUnit, setValorUnit] = useState(formatCurrencyInput(precoBase))

  const handleAddClick = () => {
    if (!descricao.trim()) return alert('Descreva o serviço externo.')
    onAdd({
      categoria: 'acabamento',
      servicoNome: 'Serviço Externo',
      formato: descricao,
      quantidade: '1',
      valorUnitario: valorUnit,
    })
    setDescricao('')
    setValorUnit(formatCurrencyInput(precoBase))
  }

  return (
    <tr className="hover:bg-gray-50 transition-colors bg-purple-50/30">
      <td className="p-3 font-medium text-gray-800">Serviço Externo</td>
      <td className="p-3" colSpan={3}>
        <input type="text" value={descricao} onChange={e => setDescricao(e.target.value)} onKeyDown={onKeyDown} placeholder="Descreva o serviço externo (ex: Revelação de fotos, Encadernação térmica...)" className="w-full px-2 py-1 border border-purple-300 bg-purple-50 rounded text-sm" />
      </td>
      <td className="p-3">
        <input type="text" value={valorUnit} onChange={e => setValorUnit(onlyDecimalChars(e.target.value))} onKeyDown={onKeyDown} onBlur={() => setValorUnit(formatCurrencyInput(parseCurrency(valorUnit)))} className="w-full px-2 py-1 border border-gray-300 rounded text-sm text-center" />
      </td>
      <td className="p-3 text-center">
        <button onClick={handleAddClick} disabled={!descricao.trim()} className="bg-purple-100 text-purple-600 hover:bg-purple-200 p-1.5 rounded-full disabled:opacity-30 disabled:cursor-not-allowed">
          <Plus size={16} />
        </button>
      </td>
    </tr>
  )
}
