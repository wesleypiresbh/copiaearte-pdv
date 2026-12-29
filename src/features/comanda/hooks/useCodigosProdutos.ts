import { useEffect, useState } from 'react'
import { supabase } from '../../../lib/supabase'
import type { CodigoProduto } from '../types'

export function useCodigosProdutos() {
  const [codigos, setCodigos] = useState<CodigoProduto[]>([])

  useEffect(() => {
    let mounted = true
    ;(async () => {
      const { data } = await supabase
        .from('codigos_produtos')
        .select('codigo, descricao, preco_base')
        .eq('ativo', true)
        .order('codigo', { ascending: true })
      if (data && mounted) setCodigos(data as CodigoProduto[])
    })()
    return () => { mounted = false }
  }, [])

  return codigos
}
