import { useEffect, useState } from 'react'
import { supabase } from '../../../lib/supabase'
import { gerarNumeroOrcamento } from '../utils/calculos'

/**
 * Gera um número único de orçamento no formato ORC-AAAA-NNNNN
 * Busca o próximo número disponível baseado no ano atual.
 */
export function useNumeroOrcamento() {
  const [numero, setNumero] = useState<string>('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let mounted = true

    ;(async () => {
      try {
        const anoAtual = new Date().getFullYear()
        
        // Busca o maior número do ano atual
        const { data, error } = await supabase
          .from('orcamentos')
          .select('numero')
          .like('numero', `ORC-${anoAtual}-%`)
          .order('numero', { ascending: false })
          .limit(1)
          .single()

        if (error && error.code !== 'PGRST116') { // PGRST116 = not found
          throw error
        }

        let sequencia = 1
        if (data?.numero) {
          // Extrai a sequência do último número (ex: "ORC-2026-00142" -> 142)
          const match = data.numero.match(/ORC-\d{4}-(\d+)/)
          if (match) {
            sequencia = parseInt(match[1], 10) + 1
          }
        }

        if (mounted) {
          setNumero(gerarNumeroOrcamento(anoAtual, sequencia))
        }
      } catch (err) {
        console.error('Erro ao gerar número do orçamento:', err)
        if (mounted) {
          setNumero(`ORC-${new Date().getFullYear()}-ERRO`)
        }
      } finally {
        if (mounted) {
          setLoading(false)
        }
      }
    })()

    return () => { mounted = false }
  }, [])

  return { numero, loading }
}
