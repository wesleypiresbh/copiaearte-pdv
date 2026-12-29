import { useState, useEffect } from 'react'
import type { FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { Eye, EyeOff, Lock, Mail, Loader2, AlertCircle, ArrowRight } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../contexts/AuthContext'
import bannerLogin from '../assets/logoCopia.png'

export default function Login() {
  const navigate = useNavigate()
  const { session } = useAuth()

  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [mostrarSenha, setMostrarSenha] = useState(false)
  const [carregando, setCarregando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  // Se já estiver autenticado, redireciona para o dashboard
  useEffect(() => {
    if (session) {
      navigate('/', { replace: true })
    }
  }, [session, navigate])

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault()
    setErro(null)

    const emailLimpo = email.trim()
    if (!emailLimpo || !senha) {
      setErro('Preencha o e-mail e a senha para continuar.')
      return
    }

    setCarregando(true)
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: emailLimpo,
        password: senha,
      })

      if (error) {
        if (error.message.toLowerCase().includes('invalid login credentials')) {
          throw new Error('E-mail ou senha incorretos.')
        }
        throw error
      }

      // Verifica se é primeiro acesso (troca de senha obrigatória)
      if (data.user) {
        const { data: perfil } = await supabase
          .from('profiles')
          .select('must_change_password')
          .eq('id', data.user.id)
          .single()

        if (perfil?.must_change_password) {
          navigate('/trocar-senha', { replace: true })
          return
        }
      }

      navigate('/', { replace: true })
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Erro ao realizar login.'
      setErro(msg)
    } finally {
      setCarregando(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-100 flex flex-col justify-between">
      {/* Faixa superior com a identidade visual */}
      <header className="w-full bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-5xl mx-auto px-4 py-3 flex justify-center">
          <img
            src={bannerLogin}
            alt="Cópia & Arte Soluções em Comunicação"
            className="w-full max-w-3xl h-auto max-h-28 object-contain"
          />
        </div>
      </header>

      {/* Área central de login */}
      <main className="flex-1 flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-md">
          <div className="bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden">
            {/* Barra de acento na cor da marca */}
            <div className="h-1.5 bg-[#9E1B32]" />

            <div className="p-8">
              <div className="text-center mb-7">
                <h1 className="text-2xl font-bold text-gray-800">Acesso ao PDV</h1>
                <p className="text-sm text-gray-500 mt-1">
                  Entre com suas credenciais de operador
                </p>
              </div>

              {erro && (
                <div className="mb-5 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm flex items-start gap-2">
                  <AlertCircle size={18} className="shrink-0 mt-0.5" />
                  <span>{erro}</span>
                </div>
              )}

              <form onSubmit={handleLogin} className="space-y-5">
                <div>
                  <label
                    htmlFor="email"
                    className="block text-sm font-medium text-gray-700 mb-1.5"
                  >
                    E-mail
                  </label>
                  <div className="relative">
                    <Mail
                      size={18}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
                    />
                    <input
                      id="email"
                      type="email"
                      autoComplete="email"
                      autoFocus
                      value={email}
                      onChange={e => setEmail(e.target.value)}
                      placeholder="seuemail@copiaearte.com.br"
                      className="w-full pl-10 pr-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#9E1B32] focus:border-[#9E1B32] transition-colors"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="senha"
                    className="block text-sm font-medium text-gray-700 mb-1.5"
                  >
                    Senha
                  </label>
                  <div className="relative">
                    <Lock
                      size={18}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
                    />
                    <input
                      id="senha"
                      type={mostrarSenha ? 'text' : 'password'}
                      autoComplete="current-password"
                      value={senha}
                      onChange={e => setSenha(e.target.value)}
                      placeholder="Digite sua senha"
                      className="w-full pl-10 pr-10 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#9E1B32] focus:border-[#9E1B32] transition-colors"
                    />
                    <button
                      type="button"
                      onClick={() => setMostrarSenha(prev => !prev)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                      title={mostrarSenha ? 'Ocultar senha' : 'Mostrar senha'}
                      tabIndex={-1}
                    >
                      {mostrarSenha ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={carregando}
                  className="w-full py-2.5 px-4 bg-[#9E1B32] hover:bg-[#841528] active:bg-[#6e1121] text-white font-bold rounded-lg transition-colors shadow-sm flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {carregando ? (
                    <>
                      <Loader2 size={18} className="animate-spin" />
                      Entrando...
                    </>
                  ) : (
                    <>
                      Entrar no Sistema
                      <ArrowRight size={18} />
                    </>
                  )}
                </button>
              </form>
            </div>
          </div>

          <p className="text-center text-xs text-gray-400 mt-6">
            Acesso restrito à equipe Cópia & Arte.
          </p>
        </div>
      </main>

      {/* Rodapé institucional */}
      <footer className="w-full bg-white border-t border-gray-200 py-3 px-4">
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-1 text-xs text-gray-500">
          <span className="font-medium text-[#4A4A4A]">
            Cópia & Arte Soluções em Comunicação
          </span>
          <span className="text-[#9E1B32] font-medium">
            Av. Dom José Gaspar, 745 • Coração Eucarístico
          </span>
          <span>
            (31) 3375-8777 · copiaearte@copiaearte.com.br
          </span>
        </div>
      </footer>
    </div>
  )
}
