import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../contexts/AuthContext'
import { Lock, ArrowLeft } from 'lucide-react'

export default function TrocarSenha() {
  const { perfil, updatePerfilLocal } = useAuth()
  const navigate = useNavigate()
  
  const [novaSenha, setNovaSenha] = useState('')
  const [confirmarSenha, setConfirmarSenha] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [sucesso, setSucesso] = useState<string | null>(null)

  const handleTrocarSenha = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setSucesso(null)

    if (novaSenha.length < 6) return setError("A senha deve ter no mínimo 6 caracteres.")
    if (novaSenha !== confirmarSenha) return setError("As senhas não conferem.")

    setLoading(true)

    try {
      // 1. Atualiza a senha no Auth
      const { error: authError } = await supabase.auth.updateUser({ password: novaSenha })
      if (authError) throw authError

      // 2. Chama a função RPC para remover a obrigatoriedade de troca
      const { error: rpcError } = await supabase.rpc('marcar_senha_alterada')
      if (rpcError) throw rpcError
      
      // 3. Atualiza o estado local para destravar a interface
      updatePerfilLocal({ must_change_password: false })

      setSucesso("Senha alterada com sucesso!")
      
      // 4. Recarrega a página para garantir que o estado seja limpo
      setTimeout(() => {
        window.location.href = '/'
      }, 1000)

    } catch (err: any) {
      setError(err.message || "Erro ao alterar a senha.")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="bg-white p-8 rounded-lg shadow-md w-full max-w-md">
        
        {!perfil?.must_change_password && (
          <button onClick={() => navigate('/')} className="text-gray-500 hover:text-gray-700 mb-6 flex items-center gap-1 text-sm font-medium">
            <ArrowLeft size={16} /> Voltar ao Dashboard
          </button>
        )}

        <div className="text-center mb-6">
          <div className="mx-auto bg-blue-100 w-16 h-16 rounded-full flex items-center justify-center mb-4">
            <Lock className="text-blue-600" size={32} />
          </div>
          <h2 className="text-2xl font-bold text-gray-800">
            {perfil?.must_change_password ? 'Primeiro Acesso' : 'Alterar Senha'}
          </h2>
          <p className="text-sm text-gray-500 mt-2">
            {perfil?.must_change_password 
              ? 'Por segurança, você precisa criar uma nova senha antes de continuar.' 
              : 'Crie uma nova senha de acesso para sua conta.'}
          </p>
        </div>
        
        {error && <div className="bg-red-100 text-red-700 p-3 rounded mb-4 text-sm text-center font-medium">{error}</div>}
        {sucesso && <div className="bg-green-100 text-green-700 p-3 rounded mb-4 text-sm text-center font-medium">{sucesso}</div>}
        
        <form onSubmit={handleTrocarSenha} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">Nova Senha</label>
            <input 
              type="password" 
              value={novaSenha} 
              onChange={e => setNovaSenha(e.target.value)} 
              required
              className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500" 
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Confirmar Nova Senha</label>
            <input 
              type="password" 
              value={confirmarSenha} 
              onChange={e => setConfirmarSenha(e.target.value)} 
              required
              className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500" 
            />
          </div>
          <button 
            type="submit" 
            disabled={loading}
            className="w-full py-2 px-4 rounded-md text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 font-bold transition-colors"
          >
            {loading ? 'Salvando...' : 'Salvar Nova Senha'}
          </button>
        </form>
      </div>
    </div>
  )
}
