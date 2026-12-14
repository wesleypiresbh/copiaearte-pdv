import { createContext, useContext, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import type { Session } from '@supabase/supabase-js';

type Perfil = {
  nome: string;
  role: 'gerente' | 'caixa' | 'atendente';
  must_change_password: boolean;
};

type AuthContextType = {
  session: Session | null;
  perfil: Perfil | null;
  loading: boolean;
  updatePerfilLocal: (dados: Partial<Perfil>) => void;
};

const AuthContext = createContext<AuthContextType>({} as AuthContextType);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [perfil, setPerfil] = useState<Perfil | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // 1. Pega a sessão inicial assim que o app carrega
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      if (session) {
        fetchPerfil(session.user.id);
      } else {
        setLoading(false);
      }
    });

    // 2. Escuta mudanças no estado de autenticação (login, logout, refresh)
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      if (session) {
        fetchPerfil(session.user.id);
      } else {
        setPerfil(null);
        setLoading(false);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  // Busca os dados do perfil na tabela 'profiles'
  async function fetchPerfil(userId: string) {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single();
        
      if (!error && data) {
        setPerfil(data);
      }
    } catch (err) {
      console.error("Erro ao buscar perfil:", err);
    } finally {
      setLoading(false);
    }
  }

  // Função que atualiza o estado da memória na mesma hora, sem esperar o banco
  const updatePerfilLocal = (dados: Partial<Perfil>) => {
    setPerfil(prev => prev ? { ...prev, ...dados } : null);
  };

  return (
    <AuthContext.Provider value={{ session, perfil, loading, updatePerfilLocal }}>
      {!loading && children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
