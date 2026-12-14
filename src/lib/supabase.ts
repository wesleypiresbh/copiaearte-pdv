import { createClient } from '@supabase/supabase-js';

// Em desenvolvimento, usa o proxy do Vite (localhost). Em produção, usa a URL real.
const supabaseUrl = import.meta.env.DEV 
  ? `${window.location.origin}/api/supabase` 
  : import.meta.env.VITE_SUPABASE_URL;

const supabaseKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error("❌ ERRO CRÍTICO: Variáveis do Supabase ausentes no .env.local");
}

export const supabase = createClient(supabaseUrl || '', supabaseKey || '');
