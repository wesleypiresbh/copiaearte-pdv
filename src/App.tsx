import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuth } from './contexts/AuthContext'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import Comanda from './pages/Comanda'
import Orcamentos from './pages/Orcamentos'
import OrcamentosLista from './pages/OrcamentosLista'
import Usuarios from './pages/Usuarios'
import TrocarSenha from './pages/TrocarSenha'
import CodigosPrecos from './pages/CodigosPrecos'

function App() {
  const { session, perfil, loading } = useAuth()

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center text-xl text-gray-600">
        Carregando sistema...
      </div>
    )
  }

  if (!session) {
    return (
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    )
  }

  if (perfil?.must_change_password === true) {
    return (
      <Routes>
        <Route path="/trocar-senha" element={<TrocarSenha />} />
        <Route path="*" element={<Navigate to="/trocar-senha" replace />} />
      </Routes>
    )
  }

  return (
    <Routes>
      <Route path="/" element={<Dashboard />} />
      <Route path="/comanda" element={<Comanda />} />
      <Route path="/orcamentos" element={<Orcamentos />} />
      <Route path="/orcamentos-lista" element={<OrcamentosLista />} />
      <Route path="/usuarios" element={<Usuarios />} />
      <Route path="/codigos-precos" element={<CodigosPrecos />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default App
