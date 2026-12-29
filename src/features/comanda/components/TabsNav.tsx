import { TABS } from '../constants/servicos'
import type { Categoria } from '../types'

interface Props {
  active: Categoria
  onChange: (c: Categoria) => void
}

export function TabsNav({ active, onChange }: Props) {
  return (
    <div className="flex flex-wrap gap-2">
      {TABS.map(tab => (
        <button
          key={tab.key}
          onClick={() => onChange(tab.key)}
          className={`px-4 py-2 rounded-t-lg font-medium text-sm transition-colors border-b-2 ${
            active === tab.key
              ? 'bg-white border-blue-600 text-blue-600'
              : 'bg-gray-100 border-transparent text-gray-500 hover:bg-gray-200'
          }`}
        >
          {tab.label}
        </button>
      ))}
    </div>
  )
}
