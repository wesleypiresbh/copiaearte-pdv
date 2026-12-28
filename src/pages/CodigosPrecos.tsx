import { useState, useEffect, useCallback, useMemo } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowLeft, Plus, Trash2, Search, Eye, EyeOff,
  Check, X, RefreshCw, Hash, Tag, Pencil,
} from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { supabase } from '../lib/supabase'

// ==========================================
// TIPOS
// ==========================================
interface CodigoProduto {
  codigo: number
  descricao: string
  preco_base: number | null
  ativo: boolean
  created_at?: string | null
}

interface ServicoPreco {
  nome: string
  preco: number
}

// Fallback usado só se a tabela servicos_precos ainda não existir
const PRECOS_FALLBACK: Record<string, number> = {
  'Cópia': 1.00,
  'Impressão AP': 1.80,
  'Impres. Couchê': 0.80,
  'Impressão Vinil': 2.50,
  'Impressão Adesivo': 3.00,
  'Plotagem AP': 25.00,
  'Plotagem Gloss': 30.00,
  'Banner Lona': 120.00,
  'Encadernação': 15.00,
  'Plastificação': 8.00,
  'Corte': 3.00,
  'Banner': 5.00,
  'Serviço Externo': 0.00,
  'Scanner': 3.00,
  'Caneta Bic trad. Preta': 2.00,
  'Caneta Bic trad. Azul': 2.00,
  'Caneta Bic trad. Vermelha': 2.00,
}

const formatCurrency = (v: number) =>
  v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

const parseMoney = (s: string): number => {
  const raw = s.trim()
  if (!raw) return 0
  const normalized = raw.includes(',')
    ? raw.replace(/\./g, '').replace(',', '.')
    : raw
  const n = parseFloat(normalized)
  return Number.isFinite(n) ? n : 0
}

const fmtMoneyInput = (n: number | null | undefined): string => {
  if (n == null) return ''
  return Number(n).toFixed(2).replace('.', ',')
}

// ==========================================
// PÁGINA
// ==========================================
export default function CodigosPrecos() {
  const { perfil } = useAuth()

  const [activeTab, setActiveTab] = useState<'codigos' | 'servicos'>('codigos')

  // ----- Códigos -----
  const [codigos, setCodigos] = useState<CodigoProduto[]>([])
  const [carregandoCodigos, setCarregandoCodigos] = useState(false)
  const [erroCodigos, setErroCodigos] = useState<string | null>(null)
  const [busca, setBusca] = useState('')
  const [mostrarInativos, setMostrarInativos] = useState(true)

  const [novoCodigo, setNovoCodigo] = useState('')
  const [novaDescricao, setNovaDescricao] = useState('')
  const [novoPreco, setNovoPreco] = useState('')
  const [novoAtivo, setNovoAtivo] = useState(true)
  const [salvandoNovo, setSalvandoNovo] = useState(false)
  const [erroNovo, setErroNovo] = useState<string | null>(null)

  const [editando, setEditando] = useState<number | null>(null)
  const [editDescricao, setEditDescricao] = useState('')
  const [editPreco, setEditPreco] = useState('')
  const [editAtivo, setEditAtivo] = useState(true)
  const [salvandoEdit, setSalvandoEdit] = useState(false)

  // ----- Serviços -----
  const [servicos, setServicos] = useState<ServicoPreco[]>([])
  const [carregandoServicos, setCarregandoServicos] = useState(false)
  const [servicosFallback, setServicosFallback] = useState(false)
  const [erroServicos, setErroServicos] = useState<string | null>(null)
  const [editServico, setEditServico] = useState<string | null>(null)
  const [editServicoPreco, setEditServicoPreco] = useState('')
  const [salvandoServico, setSalvandoServico] = useState(false)

  const isGerente = perfil?.role === 'gerente'

  // ---------- Loaders ----------
  const carregarCodigos = useCallback(async () => {
    setCarregandoCodigos(true)
    setErroCodigos(null)
    const { data, error } = await supabase
      .from('codigos_produtos')
      .select('codigo, descricao, preco_base, ativo, created_at')
      .order('codigo', { ascending: true })
    if (error) {
      setErroCodigos(error.message)
      setCodigos([])
    } else {
      setCodigos(((data || []) as CodigoProduto[]).map(c => ({
        ...c,
        codigo: Number(c.codigo),
        preco_base: c.preco_base == null ? null : Number(c.preco_base),
        ativo: !!c.ativo,
      })))
    }
    setCarregandoCodigos(false)
  }, [])

  const carregarServicos = useCallback(async () => {
    setCarregandoServicos(true)
    setErroServicos(null)
    const { data, error } = await supabase
      .from('servicos_precos')
      .select('nome, preco')
      .order('nome', { ascending: true })
    if (error) {
      setServicosFallback(true)
      setErroServicos(error.message)
      setServicos(
        Object.entries(PRECOS_FALLBACK)
          .map(([nome, preco]) => ({ nome, preco }))
          .sort((a, b) => a.nome.localeCompare(b.nome))
      )
    } else {
      setServicosFallback(false)
      setServicos(
        ((data || []) as ServicoPreco[]).map(s => ({
          nome: s.nome,
          preco: Number(s.preco),
        }))
      )
    }
    setCarregandoServicos(false)
  }, [])

  useEffect(() => {
    if (!isGerente) return
    carregarCodigos()
    carregarServicos()
  }, [isGerente, carregarCodigos, carregarServicos])

  const codigosFiltrados = useMemo(() => {
    const q = busca.trim().toLowerCase()
    return codigos.filter(c => {
      if (!mostrarInativos && !c.ativo) return false
      if (!q) return true
      return (
        String(c.codigo).includes(q) ||
        (c.descricao || '').toLowerCase().includes(q)
      )
    })
  }, [codigos, busca, mostrarInativos])

  // ---------- Ações: códigos ----------
  const handleCriarCodigo = async () => {
    setErroNovo(null)
    const cod = parseInt(novoCodigo, 10)
    if (!Number.isInteger(cod) || cod <= 0) {
      setErroNovo('Informe um código válido (inteiro positivo).')
      return
    }
    if (codigos.some(c => Number(c.codigo) === cod)) {
      setErroNovo(`O código ${cod} já existe.`)
      return
    }
    if (!novaDescricao.trim()) {
      setErroNovo('Informe a descrição.')
      return
    }
    const preco = novoPreco.trim() ? parseMoney(novoPreco) : null
    setSalvandoNovo(true)
    const { error } = await supabase.from('codigos_produtos').insert({
      codigo: cod,
      descricao: novaDescricao.trim(),
      preco_base: preco,
      ativo: novoAtivo,
    })
    setSalvandoNovo(false)
    if (error) {
      setErroNovo(error.message)
      return
    }
    setNovoCodigo('')
    setNovaDescricao('')
    setNovoPreco('')
    setNovoAtivo(true)
    carregarCodigos()
  }

  const iniciarEdicao = (c: CodigoProduto) => {
    setEditando(Number(c.codigo))
    setEditDescricao(c.descricao || '')
    setEditPreco(c.preco_base == null ? '' : fmtMoneyInput(Number(c.preco_base)))
    setEditAtivo(!!c.ativo)
  }

  const salvarEdicao = async (codigo: number) => {
    if (!editDescricao.trim()) {
      alert('Informe a descrição.')
      return
    }
    const preco = editPreco.trim() ? parseMoney(editPreco) : null
    setSalvandoEdit(true)
    const { error } = await supabase
      .from('codigos_produtos')
      .update({
        descricao: editDescricao.trim(),
        preco_base: preco,
        ativo: editAtivo,
      })
      .eq('codigo', codigo)
    setSalvandoEdit(false)
    if (error) {
      alert('Erro ao salvar: ' + error.message)
      return
    }
    setEditando(null)
    carregarCodigos()
  }

  const toggleAtivo = async (c: CodigoProduto) => {
    const { error } = await supabase
      .from('codigos_produtos')
      .update({ ativo: !c.ativo })
      .eq('codigo', c.codigo)
    if (error) {
      alert('Erro ao alterar status: ' + error.message)
      return
    }
    carregarCodigos()
  }

  const excluirCodigo = async (c: CodigoProduto) => {
    if (!confirm(`Excluir o código ${c.codigo} — ${c.descricao}?`)) return
    const { error } = await supabase
      .from('codigos_produtos')
      .delete()
      .eq('codigo', c.codigo)
    if (error) {
      alert('Erro ao excluir: ' + error.message)
      return
    }
    carregarCodigos()
  }

  // ---------- Ações: serviços ----------
  const iniciarEdicaoServico = (s: ServicoPreco) => {
    setEditServico(s.nome)
    setEditServicoPreco(fmtMoneyInput(s.preco))
  }

  const salvarServico = async (nome: string) => {
    if (servicosFallback) {
      alert('Tabela servicos_precos ainda não existe. Rode a migration 0005 no SQL Editor.')
      return
    }
    const preco = parseMoney(editServicoPreco)
    setSalvandoServico(true)
    const { error } = await supabase
      .from('servicos_precos')
      .upsert({ nome, preco }, { onConflict: 'nome' })
    setSalvandoServico(false)
    if (error) {
      alert('Erro ao salvar preço: ' + error.message)
      return
    }
    setEditServico(null)
    carregarServicos()
  }

  // ---------- Guards ----------
  if (!perfil) {
    return (
      <div className="min-h-screen flex items-center justify-center text-gray-400 text-sm">
        Carregando...
      </div>
    )
  }

  if (!isGerente) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 max-w-md text-center">
          <h1 className="text-lg font-bold text-gray-800 mb-2">Acesso restrito</h1>
          <p className="text-sm text-gray-600 mb-4">
            Apenas o gerente pode gerenciar códigos e preços.
          </p>
          <Link
            to="/"
            className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-md text-sm font-medium"
          >
            <ArrowLeft size={16} /> Voltar ao Dashboard
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      <header className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-4 py-3 flex justify-between items-center">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-gray-600 hover:text-blue-600 font-medium"
          >
            <ArrowLeft size={18} /> Voltar
          </Link>
          <div className="text-center">
            <h1 className="text-xl font-bold text-gray-800">Códigos e Preços</h1>
            <p className="text-xs text-gray-500">Gestão — {perfil?.nome}</p>
          </div>
          <div className="w-20"></div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 mt-6 space-y-6">
        {/* Abas */}
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setActiveTab('codigos')}
            className={`px-4 py-2 rounded-t-lg font-medium text-sm transition-colors border-b-2 inline-flex items-center gap-2 ${
              activeTab === 'codigos'
                ? 'bg-white border-blue-600 text-blue-600'
                : 'bg-gray-100 border-transparent text-gray-500 hover:bg-gray-200'
            }`}
          >
            <Hash size={16} /> Códigos de Produtos
          </button>
          <button
            onClick={() => setActiveTab('servicos')}
            className={`px-4 py-2 rounded-t-lg font-medium text-sm transition-colors border-b-2 inline-flex items-center gap-2 ${
              activeTab === 'servicos'
                ? 'bg-white border-blue-600 text-blue-600'
                : 'bg-gray-100 border-transparent text-gray-500 hover:bg-gray-200'
            }`}
          >
            <Tag size={16} /> Preços de Serviços
          </button>
        </div>

        {/* ====================== ABA: CÓDIGOS ====================== */}
        {activeTab === 'codigos' && (
          <>
            {/* Formulário novo */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
              <h2 className="font-bold text-gray-800 mb-3 flex items-center gap-2">
                <Plus size={18} className="text-blue-600" /> Novo código
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-12 gap-2 items-end">
                <div className="md:col-span-2">
                  <label className="block text-xs font-medium text-gray-600 mb-1">
                    Código *
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={novoCodigo}
                    onChange={e => setNovoCodigo(e.target.value.replace(/\D/g, ''))}
                    placeholder="Ex: 44"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm text-center font-bold"
                  />
                </div>
                <div className="md:col-span-5">
                  <label className="block text-xs font-medium text-gray-600 mb-1">
                    Descrição *
                  </label>
                  <input
                    type="text"
                    value={novaDescricao}
                    onChange={e => setNovaDescricao(e.target.value)}
                    placeholder="Ex: Cartão de visita couchê 300gr"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-xs font-medium text-gray-600 mb-1">
                    Preço Base (R$)
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={novoPreco}
                    onChange={e => setNovoPreco(e.target.value.replace(/[^0-9,.]/g, ''))}
                    placeholder="0,00"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm text-center"
                  />
                </div>
                <div className="md:col-span-1">
                  <label className="block text-xs font-medium text-gray-600 mb-1">
                    Ativo
                  </label>
                  <div className="flex items-center h-[38px]">
                    <input
                      type="checkbox"
                      checked={novoAtivo}
                      onChange={e => setNovoAtivo(e.target.checked)}
                      className="w-4 h-4"
                    />
                  </div>
                </div>
                <div className="md:col-span-2 flex justify-end">
                  <button
                    onClick={handleCriarCodigo}
                    disabled={salvandoNovo}
                    className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-md text-sm font-bold flex items-center gap-1 disabled:opacity-50"
                  >
                    <Plus size={16} /> {salvandoNovo ? 'Salvando...' : 'Adicionar'}
                  </button>
                </div>
              </div>
              {erroNovo && (
                <p className="text-xs text-red-600 font-medium mt-2">{erroNovo}</p>
              )}
            </div>

            {/* Filtros */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-3 flex flex-wrap gap-2 items-center">
              <div className="relative flex-1 min-w-[200px]">
                <Search
                  size={16}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                />
                <input
                  type="text"
                  value={busca}
                  onChange={e => setBusca(e.target.value)}
                  placeholder="Buscar por código ou descrição..."
                  className="w-full pl-9 pr-3 py-2 border border-gray-300 rounded-md text-sm"
                />
              </div>
              <label className="inline-flex items-center gap-2 text-sm text-gray-600">
                <input
                  type="checkbox"
                  checked={mostrarInativos}
                  onChange={e => setMostrarInativos(e.target.checked)}
                />
                Mostrar inativos
              </label>
              <button
                onClick={carregarCodigos}
                className="px-3 py-2 border border-gray-300 rounded-md text-sm text-gray-600 hover:bg-gray-50 inline-flex items-center gap-1"
              >
                <RefreshCw size={14} /> Atualizar
              </button>
            </div>

            {/* Tabela */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-gray-50 text-gray-600 font-medium border-b border-gray-200">
                  <tr>
                    <th className="p-3 w-20 text-center">Código</th>
                    <th className="p-3">Descrição</th>
                    <th className="p-3 w-28 text-right">Preço Base</th>
                    <th className="p-3 w-24 text-center">Status</th>
                    <th className="p-3 w-32 text-center">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {carregandoCodigos && (
                    <tr>
                      <td colSpan={5} className="p-6 text-center text-gray-400">
                        Carregando...
                      </td>
                    </tr>
                  )}
                  {!carregandoCodigos && erroCodigos && (
                    <tr>
                      <td colSpan={5} className="p-6 text-center text-red-600">
                        Erro: {erroCodigos}
                      </td>
                    </tr>
                  )}
                  {!carregandoCodigos && !erroCodigos && codigosFiltrados.length === 0 && (
                    <tr>
                      <td colSpan={5} className="p-6 text-center text-gray-400">
                        Nenhum código encontrado.
                      </td>
                    </tr>
                  )}
                  {!carregandoCodigos && !erroCodigos && codigosFiltrados.map(c => {
                    const emEdicao = editando === Number(c.codigo)
                    return (
                      <tr
                        key={c.codigo}
                        className={`hover:bg-gray-50 ${!c.ativo ? 'bg-gray-50/60 text-gray-400' : ''}`}
                      >
                        <td className="p-3 font-bold text-center">{c.codigo}</td>
                        <td className="p-3">
                          {emEdicao ? (
                            <input
                              type="text"
                              value={editDescricao}
                              onChange={e => setEditDescricao(e.target.value)}
                              className="w-full px-2 py-1 border border-blue-400 bg-blue-50 rounded text-sm"
                            />
                          ) : (
                            c.descricao
                          )}
                        </td>
                        <td className="p-3 text-right">
                          {emEdicao ? (
                            <input
                              type="text"
                              inputMode="decimal"
                              value={editPreco}
                              onChange={e =>
                                setEditPreco(e.target.value.replace(/[^0-9,.]/g, ''))
                              }
                              className="w-full px-2 py-1 border border-blue-400 bg-blue-50 rounded text-sm text-right"
                            />
                          ) : c.preco_base == null ? (
                            '—'
                          ) : (
                            formatCurrency(Number(c.preco_base))
                          )}
                        </td>
                        <td className="p-3 text-center">
                          {emEdicao ? (
                            <input
                              type="checkbox"
                              checked={editAtivo}
                              onChange={e => setEditAtivo(e.target.checked)}
                            />
                          ) : (
                            <button
                              onClick={() => toggleAtivo(c)}
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${
                                c.ativo
                                  ? 'bg-green-100 text-green-700 hover:bg-green-200'
                                  : 'bg-gray-200 text-gray-600 hover:bg-gray-300'
                              }`}
                              title="Alternar ativo/inativo"
                            >
                              {c.ativo ? <Eye size={12} /> : <EyeOff size={12} />}
                              {c.ativo ? 'Ativo' : 'Inativo'}
                            </button>
                          )}
                        </td>
                        <td className="p-3 text-center">
                          {emEdicao ? (
                            <div className="flex justify-center gap-1">
                              <button
                                onClick={() => salvarEdicao(c.codigo)}
                                disabled={salvandoEdit}
                                className="bg-green-100 text-green-700 hover:bg-green-200 p-1.5 rounded-full disabled:opacity-50"
                                title="Salvar"
                              >
                                <Check size={14} />
                              </button>
                              <button
                                onClick={() => setEditando(null)}
                                className="bg-gray-100 text-gray-600 hover:bg-gray-200 p-1.5 rounded-full"
                                title="Cancelar"
                              >
                                <X size={14} />
                              </button>
                            </div>
                          ) : (
                            <div className="flex justify-center gap-1">
                              <button
                                onClick={() => iniciarEdicao(c)}
                                className="bg-blue-100 text-blue-600 hover:bg-blue-200 p-1.5 rounded-full"
                                title="Editar"
                              >
                                <Pencil size={14} />
                              </button>
                              <button
                                onClick={() => excluirCodigo(c)}
                                className="bg-red-100 text-red-600 hover:bg-red-200 p-1.5 rounded-full"
                                title="Excluir"
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}

        {/* ====================== ABA: SERVIÇOS ====================== */}
        {activeTab === 'servicos' && (
          <>
            {servicosFallback && (
              <div className="bg-yellow-50 border border-yellow-200 text-yellow-800 rounded-lg p-3 text-sm">
                <strong>Atenção:</strong> a tabela <code>servicos_precos</code> ainda
                não existe no banco
                {erroServicos ? ` (${erroServicos})` : ''}. Os preços abaixo são os
                valores padrão do código. Rode a migration{' '}
                <code>0005_servicos_precos.sql</code> no SQL Editor para habilitar a
                edição.
              </div>
            )}

            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-3 flex items-center justify-between gap-3">
              <div className="text-sm text-gray-600">
                Edite o preço base dos serviços fixos. Estes valores alimentam
                automaticamente a Comanda.
              </div>
              <button
                onClick={carregarServicos}
                className="px-3 py-2 border border-gray-300 rounded-md text-sm text-gray-600 hover:bg-gray-50 inline-flex items-center gap-1"
              >
                <RefreshCw size={14} /> Atualizar
              </button>
            </div>

            <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-gray-50 text-gray-600 font-medium border-b border-gray-200">
                  <tr>
                    <th className="p-3">Serviço</th>
                    <th className="p-3 w-40 text-right">Preço Base (R$)</th>
                    <th className="p-3 w-32 text-center">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {carregandoServicos && (
                    <tr>
                      <td colSpan={3} className="p-6 text-center text-gray-400">
                        Carregando...
                      </td>
                    </tr>
                  )}
                  {!carregandoServicos && servicos.map(s => {
                    const emEdicao = editServico === s.nome
                    return (
                      <tr key={s.nome} className="hover:bg-gray-50">
                        <td className="p-3 font-medium text-gray-800">{s.nome}</td>
                        <td className="p-3 text-right">
                          {emEdicao ? (
                            <input
                              type="text"
                              inputMode="decimal"
                              value={editServicoPreco}
                              onChange={e =>
                                setEditServicoPreco(
                                  e.target.value.replace(/[^0-9,.]/g, '')
                                )
                              }
                              className="w-full px-2 py-1 border border-blue-400 bg-blue-50 rounded text-sm text-right"
                            />
                          ) : (
                            formatCurrency(s.preco)
                          )}
                        </td>
                        <td className="p-3 text-center">
                          {emEdicao ? (
                            <div className="flex justify-center gap-1">
                              <button
                                onClick={() => salvarServico(s.nome)}
                                disabled={salvandoServico || servicosFallback}
                                className="bg-green-100 text-green-700 hover:bg-green-200 p-1.5 rounded-full disabled:opacity-50"
                                title="Salvar"
                              >
                                <Check size={14} />
                              </button>
                              <button
                                onClick={() => setEditServico(null)}
                                className="bg-gray-100 text-gray-600 hover:bg-gray-200 p-1.5 rounded-full"
                                title="Cancelar"
                              >
                                <X size={14} />
                              </button>
                            </div>
                          ) : (
                            <button
                              onClick={() => iniciarEdicaoServico(s)}
                              disabled={servicosFallback}
                              className="bg-blue-100 text-blue-600 hover:bg-blue-200 p-1.5 rounded-full disabled:opacity-30 disabled:cursor-not-allowed"
                              title={
                                servicosFallback
                                  ? 'Rode a migration 0005 para editar'
                                  : 'Editar preço'
                              }
                            >
                              <Pencil size={14} />
                            </button>
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </main>
    </div>
  )
}
