import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, Shield, User, Plus, Pencil, Trash2, X, AlertTriangle } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../contexts/AuthContext'

interface Profile {
  id: string;
  nome: string;
  email: string;
  role: 'gerente' | 'caixa' | 'atendente';
}

export default function Usuarios() {
  const { perfil: meuPerfil } = useAuth()
  const [usuarios, setUsuarios] = useState<Profile[]>([])
  const [carregando, setCarregando] = useState(true)
  const [salvando, setSalvando] = useState(false)

  // Estados dos Modais
  const [isCreateOpen, setIsCreateOpen] = useState(false)
  const [isEditOpen, setIsEditOpen] = useState(false)
  const [userToDelete, setUserToDelete] = useState<Profile | null>(null)

  // Formulários
  const [formData, setFormData] = useState<{
    id: string;
    nome: string;
    email: string;
    password?: string;
    role: string;
  }>({ id: '', nome: '', email: '', password: '', role: 'atendente' })

  const [erro, setErro] = useState<string | null>(null)

  useEffect(() => {
    fetchUsuarios()
  }, [])

  const fetchUsuarios = async () => {
    const { data, error } = await supabase.from('profiles').select('*').order('nome')
    if (!error && data) setUsuarios(data)
    setCarregando(false)
  }

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    setErro(null)
    if (formData.password && formData.password.length < 6) {
      return setErro("A senha deve ter no mínimo 6 caracteres.")
    }
    setSalvando(true)
    const { error } = await supabase.rpc('admin_create_user', {
      new_email: formData.email,
      new_password: formData.password || '',
      new_name: formData.nome,
      new_role: formData.role
    })
    if (error) {
      setErro(error.message)
    } else {
      setIsCreateOpen(false)
      setFormData({ id: '', nome: '', email: '', password: '', role: 'atendente' })
      fetchUsuarios()
    }
    setSalvando(false)
  }

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErro(null)
    setSalvando(true)
    const { error } = await supabase
      .from('profiles')
      .update({ nome: formData.nome, role: formData.role })
      .eq('id', formData.id)
    if (error) {
      setErro(error.message)
    } else {
      setIsEditOpen(false)
      fetchUsuarios()
    }
    setSalvando(false)
  }

  const handleDelete = async () => {
    if (!userToDelete) return
    setSalvando(true)
    const { error } = await supabase.rpc('admin_delete_user', { target_user_id: userToDelete.id })
    if (error) {
      alert("Erro ao excluir: " + error.message)
    } else {
      setUserToDelete(null)
      fetchUsuarios()
    }
    setSalvando(false)
  }

  if (meuPerfil?.role !== 'gerente') {
    return <div className="p-8 text-center text-red-600 font-bold">Acesso negado.</div>
  }

  return (
    <div className="min-h-screen bg-gray-50 p-4 md:p-8">
      <div className="max-w-5xl mx-auto">
        <div className="flex justify-between items-center mb-6">
          <Link to="/" className="inline-flex items-center gap-2 text-blue-600 hover:underline font-medium">
            <ArrowLeft size={18} /> Voltar
          </Link>
          <button
            onClick={() => {
              setFormData({ id: '', nome: '', email: '', password: '', role: 'atendente' })
              setErro(null)
              setIsCreateOpen(true)
            }}
            className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-md font-bold flex items-center gap-2 transition-colors shadow-sm"
          >
            <Plus size={18} /> Novo Usuário
          </button>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
          <div className="bg-gray-50 p-6 border-b border-gray-200 flex items-center gap-3">
            <Shield className="text-blue-600" size={28} />
            <div>
              <h1 className="text-xl font-bold text-gray-800">Gestão de Usuários</h1>
              <p className="text-sm text-gray-500">Adicione, edite ou remova membros da equipe.</p>
            </div>
          </div>
          <div className="p-6 overflow-x-auto">
            {carregando ? (
              <p className="text-center text-gray-500 py-8">Carregando...</p>
            ) : (
              <table className="w-full text-sm text-left">
                <thead className="bg-gray-100 text-gray-600 font-medium">
                  <tr>
                    <th className="p-3 rounded-tl-lg">Nome</th>
                    <th className="p-3">E-mail</th>
                    <th className="p-3">Cargo</th>
                    <th className="p-3 text-center rounded-tr-lg">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {usuarios.map(user => (
                    <tr key={user.id} className="hover:bg-gray-50">
                      <td className="p-3 font-medium text-gray-800 flex items-center gap-2">
                        <User size={16} className="text-gray-400" /> {user.nome || 'Sem nome'}
                      </td>
                      <td className="p-3 text-gray-600">{user.email}</td>
                      <td className="p-3">
                        <span className={`px-2 py-1 rounded-full text-xs font-bold capitalize
                          ${user.role === 'gerente' ? 'bg-purple-100 text-purple-700' :
                            user.role === 'caixa' ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-700'}`}>
                          {user.role}
                        </span>
                      </td>
                      <td className="p-3 flex justify-center gap-2">
                        <button
                          onClick={() => {
                            setFormData({ ...user, password: '' })
                            setErro(null)
                            setIsEditOpen(true)
                          }}
                          disabled={user.id === (meuPerfil as unknown as Profile)?.id}
                          className="p-1.5 text-blue-600 hover:bg-blue-50 rounded disabled:opacity-30"
                          title="Editar"
                        >
                          <Pencil size={16} />
                        </button>
                        <button
                          onClick={() => setUserToDelete(user)}
                          disabled={user.id === (meuPerfil as unknown as Profile)?.id}
                          className="p-1.5 text-red-600 hover:bg-red-50 rounded disabled:opacity-30"
                          title="Excluir"
                        >
                          <Trash2 size={16} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>

      {/* --- MODAL DE CRIAÇÃO --- */}
      {isCreateOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-md overflow-hidden">
            <div className="bg-gray-50 p-4 border-b border-gray-200 flex justify-between items-center">
              <h3 className="font-bold text-gray-800">Novo Usuário</h3>
              <button onClick={() => setIsCreateOpen(false)} className="text-gray-400 hover:text-gray-600">
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleCreate} className="p-6 space-y-4">
              {erro && <div className="bg-red-100 text-red-700 p-2 rounded text-sm text-center">{erro}</div>}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Nome</label>
                <input
                  required
                  type="text"
                  value={formData.nome}
                  onChange={e => setFormData({ ...formData, nome: e.target.value })}
                  className="w-full px-3 py-2 border rounded-md"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">E-mail</label>
                <input
                  required
                  type="email"
                  value={formData.email}
                  onChange={e => setFormData({ ...formData, email: e.target.value })}
                  className="w-full px-3 py-2 border rounded-md"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Senha (mín. 6 caracteres)</label>
                <input
                  required
                  type="password"
                  value={formData.password || ''}
                  onChange={e => setFormData({ ...formData, password: e.target.value })}
                  className="w-full px-3 py-2 border rounded-md"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Cargo</label>
                <select
                  value={formData.role}
                  onChange={e => setFormData({ ...formData, role: e.target.value })}
                  className="w-full px-3 py-2 border rounded-md"
                >
                  <option value="atendente">Atendente</option>
                  <option value="caixa">Caixa</option>
                  <option value="gerente">Gerente</option>
                </select>
              </div>
              <div className="pt-4 flex gap-3">
                <button
                  type="button"
                  onClick={() => setIsCreateOpen(false)}
                  className="flex-1 py-2 border rounded-md text-gray-700 hover:bg-gray-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={salvando}
                  className="flex-1 py-2 bg-green-600 text-white rounded-md font-bold hover:bg-green-700 disabled:opacity-50"
                >
                  {salvando ? 'Criando...' : 'Criar Usuário'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- MODAL DE EDIÇÃO --- */}
      {isEditOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-md overflow-hidden">
            <div className="bg-gray-50 p-4 border-b border-gray-200 flex justify-between items-center">
              <h3 className="font-bold text-gray-800">Editar Usuário</h3>
              <button onClick={() => setIsEditOpen(false)} className="text-gray-400 hover:text-gray-600">
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleEdit} className="p-6 space-y-4">
              {erro && <div className="bg-red-100 text-red-700 p-2 rounded text-sm text-center">{erro}</div>}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Nome</label>
                <input
                  required
                  type="text"
                  value={formData.nome}
                  onChange={e => setFormData({ ...formData, nome: e.target.value })}
                  className="w-full px-3 py-2 border rounded-md"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">E-mail (Não editável)</label>
                <input
                  disabled
                  type="email"
                  value={formData.email}
                  className="w-full px-3 py-2 border rounded-md bg-gray-100 text-gray-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Cargo</label>
                <select
                  value={formData.role}
                  onChange={e => setFormData({ ...formData, role: e.target.value })}
                  className="w-full px-3 py-2 border rounded-md"
                >
                  <option value="atendente">Atendente</option>
                  <option value="caixa">Caixa</option>
                  <option value="gerente">Gerente</option>
                </select>
              </div>
              <div className="pt-4 flex gap-3">
                <button
                  type="button"
                  onClick={() => setIsEditOpen(false)}
                  className="flex-1 py-2 border rounded-md text-gray-700 hover:bg-gray-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={salvando}
                  className="flex-1 py-2 bg-blue-600 text-white rounded-md font-bold hover:bg-blue-700 disabled:opacity-50"
                >
                  {salvando ? 'Salvando...' : 'Salvar Alterações'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- MODAL DE EXCLUSÃO --- */}
      {userToDelete && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-sm overflow-hidden">
            <div className="p-6 text-center">
              <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-red-100 mb-4">
                <AlertTriangle className="h-6 w-6 text-red-600" />
              </div>
              <h3 className="text-lg font-bold text-gray-900 mb-2">Excluir Usuário</h3>
              <p className="text-sm text-gray-500">
                Tem certeza que deseja excluir <strong>{userToDelete.nome}</strong>? Esta ação não pode ser desfeita e todas as comandas dele ficarão sem operador.
              </p>
            </div>
            <div className="bg-gray-50 p-4 flex gap-3">
              <button
                onClick={() => setUserToDelete(null)}
                className="flex-1 py-2 border rounded-md text-gray-700 hover:bg-gray-100 font-medium"
              >
                Cancelar
              </button>
              <button
                onClick={handleDelete}
                disabled={salvando}
                className="flex-1 py-2 bg-red-600 text-white rounded-md font-bold hover:bg-red-700 disabled:opacity-50"
              >
                {salvando ? 'Excluindo...' : 'Sim, Excluir'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
