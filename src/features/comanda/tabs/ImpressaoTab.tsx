import { useState } from 'react'
import { Plus } from 'lucide-react'
import { PRECOS_FALLBACK } from '../constants/precos'
import { SERVICOS_CONFIG } from '../constants/servicos'
import { useLineItem } from '../hooks/useLineItem'
import type { OnAddFn, OnKeyDownFn, ServicoConfig } from '../types'

interface Props {
  onAdd: OnAddFn
  onKeyDown: OnKeyDownFn
}

export function ImpressaoTab({ onAdd, onKeyDown }: Props) {
  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-x-auto">
      <table data-enter-group className="w-full text-sm text-left">
        <thead className="bg-gray-50 text-gray-600 font-medium border-b border-gray-200">
          <tr>
            <th className="p-3">Serviço</th>
            <th className="p-3 w-40">Formato</th>
            <th className="p-3 w-28">Gramatura</th>
            <th className="p-3 w-24">COR</th>
            <th className="p-3 w-20">Qtd</th>
            <th className="p-3 w-24">Unit.</th>
            <th className="p-3 w-16 text-center">Add</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {SERVICOS_CONFIG.impressao.map(s => (
            <LinhaImpressao key={s.nome} servico={s} onAdd={onAdd} onKeyDown={onKeyDown} />
          ))}
        </tbody>
      </table>
    </div>
  )
}

function LinhaImpressao({ servico, onAdd, onKeyDown }: { servico: ServicoConfig; onAdd: OnAddFn; onKeyDown: OnKeyDownFn }) {
  const [formato, setFormato] = useState(servico.formatos[0] || '')
  const [medidaFormato, setMedidaFormato] = useState('')
  const [gramatura, setGramatura] = useState(servico.gramaturas[0] || '')
  const [medidaGramatura, setMedidaGramatura] = useState('')
  const [tipoCor, setTipoCor] = useState(servico.opcoes[0] || '')

  const precoBase = PRECOS_FALLBACK[servico.nome] ?? 0
  const {
    quantidade, setQuantidade,
    valorUnit, setValorUnit,
    resetValor, formatOnBlur,
  } = useLineItem({ precoBase })

  const handleAddClick = () => {
    if (formato === 'Personalizado' && !medidaFormato.trim()) return alert('Preencha o formato personalizado.')
    if (gramatura === 'Personalizado' && !medidaGramatura.trim()) return alert('Preencha a gramatura personalizada.')

    onAdd({
      categoria: 'impressao',
      servicoNome: servico.nome,
      formato: formato === 'Personalizado' ? medidaFormato : formato,
      gramatura: gramatura === 'Personalizado' ? medidaGramatura : gramatura,
      tipoCor,
      quantidade,
      valorUnitario: valorUnit,
    })

    resetValor()
    setMedidaFormato('')
    setMedidaGramatura('')
    setFormato(servico.formatos[0] || '')
    setGramatura(servico.gramaturas[0] || '')
    setTipoCor(servico.opcoes[0] || '')
  }

  return (
    <tr className="hover:bg-gray-50 transition-colors">
      <td className="p-3 font-medium text-gray-800">{servico.nome}</td>
      <td className="p-3">
        {formato === 'Personalizado' ? (
          <input type="text" value={medidaFormato} onChange={e => setMedidaFormato(e.target.value)} onKeyDown={onKeyDown} placeholder="Ex: 200 x 300 mm" className="w-full px-2 py-1 border border-blue-400 bg-blue-50 rounded text-sm" />
        ) : (
          <select value={formato} onChange={e => setFormato(e.target.value)} onKeyDown={onKeyDown} className="w-full px-2 py-1 border border-gray-300 rounded text-sm">
            {servico.formatos.map(f => <option key={f} value={f}>{f}</option>)}
          </select>
        )}
      </td>
      <td className="p-3">
        {gramatura === 'Personalizado' ? (
          <input type="text" value={medidaGramatura} onChange={e => setMedidaGramatura(e.target.value)} onKeyDown={onKeyDown} placeholder="Ex: 180gr" className="w-full px-2 py-1 border border-blue-400 bg-blue-50 rounded text-sm" />
        ) : (
          <select value={gramatura} onChange={e => setGramatura(e.target.value)} onKeyDown={onKeyDown} className="w-full px-2 py-1 border border-gray-300 rounded text-sm">
            {servico.gramaturas.map(g => <option key={g} value={g}>{g}</option>)}
          </select>
        )}
      </td>
      <td className="p-3">
        <select value={tipoCor} onChange={e => setTipoCor(e.target.value)} onKeyDown={onKeyDown} className="w-full px-2 py-1 border border-gray-300 rounded text-sm">
          {servico.opcoes.map(o => <option key={o} value={o}>{o}</option>)}
        </select>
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
