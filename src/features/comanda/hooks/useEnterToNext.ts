import { useCallback } from 'react'
import type { KeyboardEvent } from 'react'

/**
 * Enter avança foco para o próximo campo focável dentro do container
 * marcado com `data-enter-group`. Não depende de <table>.
 */
export function useEnterToNext() {
  return useCallback((e: KeyboardEvent<HTMLElement>) => {
    if (e.key !== 'Enter') return
    if (e.currentTarget.tagName === 'BUTTON') return
    e.preventDefault()

    const container = (e.currentTarget as HTMLElement).closest('[data-enter-group]')
    if (!container) return

    const focusable = Array.from(
      container.querySelectorAll<HTMLElement>(
        'input:not([disabled]), select:not([disabled]), button:not([disabled])'
      )
    )

    const idx = focusable.indexOf(e.currentTarget as HTMLElement)
    const next = focusable[idx + 1]
    if (next) {
      next.focus()
      if (next instanceof HTMLInputElement && next.type !== 'number') {
        next.select()
      }
    }
  }, [])
}
