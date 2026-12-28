# Projeto — Cópia & Arte Soluções Gráficas (PDV)

## Visão Geral
Sistema PDV (Ponto de Venda) para gráfica "Cópia & Arte Soluções Gráficas". Permite criar comandas de serviços, receber pagamentos, gerar recibos imprimíveis, controlar caixa e gerenciar usuários.

**Stack:** Vite 5 + React 18 + TypeScript 5.5 + Tailwind CSS v4 + Supabase (Auth + Postgres + RLS) + lucide-react + react-router-dom 6.

---

## Perfis de acesso

| Perfil | Permissões |
|---|---|
| **Gerente** | Acesso total (comandas, usuários, recebimentos, relatórios, caixa) |
| **Caixa** | Comandas + recebimentos + relatórios |
| **Atendente** | Apenas criação de comandas |

---

## ✅ Funcionalidades Implementadas

### Autenticação
- Login com Supabase Auth
- Troca de senha obrigatória no primeiro acesso (`profiles.must_change_password`, default `true`)
- Proteção de rotas por perfil

### Dashboard
- Cards de ações (Nova Comanda, Gestão de Usuários, Alterar Senha)
- Faturamento do dia (caixa/gerente)
- Abas: Aguardando Pagamento / Recebidas
- Filtros de data nas recebidas (Hoje / 7 dias / 30 dias / Personalizado)
- Modal de pagamento (Dinheiro, PIX, Cartão Crédito/Débito)
- Recibo imprimível por comanda
- Relatório de recebidas imprimível

### Comanda (5 abas independentes)

**Arquitetura atual (refatorada):** cada aba é um componente próprio — o estado de uma aba não vaza para outra (trocar de aba desmonta a tabela anterior):

| Aba | Componente | Linha |
|---|---|---|
| Impressão | `ImpressaoTab` | `LinhaImpressao` (com Gramatura) |
| Plotagem | `PlotagemTab` | `LinhaSimples` (compartilhada com Digital) |
| Acabamento | `AcabamentoTab` | `LinhaAcabamento` + `LinhaServicoExterno` |
| Digital | `DigitalTab` | `LinhaSimples` |
| Papelaria | `PapelariaTab` | `LinhaPapelaria` + `LinhaPersonalizada` |

### Comportamentos especiais
- **Enter avança para próximo campo** em todos os inputs/selects dentro da tabela (`useEnterToNext`; ignora `<button>`)
- **"Personalizado"** vira input de texto em Formato/Gramatura/Tipo (Impressão, Plotagem, Digital)
- **Serviço Externo:** campo único de descrição (`colSpan` 3) + Unit. + Add
- **Ordem das opções:** sempre P&B primeiro, depois Cor
- **Cálculo automático** de total no carrinho e no resumo
- **Resumo** filtra campos vazios (não exibe `•` duplicado)
- **Código do produto:** busca por código (Enter no campo Código → busca → foco na Descrição → Qtd → Unit → Enter adiciona)

### Regras específicas da aba Acabamento
- **Corte:** Formato = `<select>` com `Grafhtec` / `Manual` + opção `Outro…` (input livre). TIPO = input livre. **Gramatura nunca se aplica.**
- **Banner (acabamento):** Formato = select `Bastão` / `Canaleta` / `Ilhós` + `Outro…`. TIPO = input livre.
- **Encadernação:** Formato = select `Espiral` / `Capa Dura` / `Wire-O` / `Caneco` + `Outro…`. TIPO = select `Tipo 01..04`.
- **Plastificação:** Formato = select `Fosca` / `Brilhante` + `Outro…`. TIPO = select `Tipo 01..04`.
- **Serviço Externo:** descrição única (colSpan) + valor.
- **Vinco:** removido do sistema (serviço, preço e opções).

### Regras específicas da aba Impressão
- **Cópia, Impressão AP e Impres. Couchê** usam o mesmo conjunto de formatos: `A4 Frente`, `A4 Frente Verso`, `A3 Frente`, `A3 Frente Verso`.
- **Impressão Vinil e Impressão Adesivo:** `A4`, `A3`, `Personalizado`.
- Gramatura só existe nesta aba (não é renderizada em Plotagem, Acabamento, Digital, Papelaria).

### Regras específicas da aba Papelaria
- Produtos fixos (Canetas Bic) com Qtd + Unit + Total por linha
- Linhas personalizadas (`LinhaPersonalizada`) adicionadas dinamicamente
- Linha "Personalizar / Adicionar outro produto" cria nova linha livre

---

## 🗂️ Estrutura do Projeto

copiaearte-pdv/
├── public/
│ ├── favicon.svg
│ └── icons.svg
├── src/
│ ├── assets/
│ │ ├── hero.png
│ │ ├── react.svg
│ │ └── vite.svg
│ ├── contexts/
│ │ └── AuthContext.tsx
│ ├── lib/
│ │ └── supabase.ts
│ ├── pages/
│ │ ├── Comanda.tsx
│ │ ├── Dashboard.tsx
│ │ ├── Login.tsx
│ │ ├── TrocarSenha.tsx
│ │ └── Usuarios.tsx
│ ├── App.tsx
│ ├── index.css
│ └── main.tsx
├── .env.example ← NOVO (documentado abaixo)
├── .env.local ← (gitignored)
├── .gitignore
├── index.html
├── package.json
├── tsconfig.json
├── tsconfig.node.json
└── vite.config.ts ← proxy validado nesta sessão


---

## ⚙️ Configuração de Ambiente

### `.env.local` (local, não versionado)


### Proxy Vite (validado)
`vite.config.ts` configura:
```ts
server: {
  proxy: {
    '/api/supabase': {
      target: env.VITE_SUPABASE_URL,
      changeOrigin: true,
      secure: false,
      ws: true,                                    // Realtime (onAuthStateChange)
      rewrite: (path) => path.replace(/^\/api\/supabase/, ''),
    },
  },
}

Em dev, supabase.ts aponta para ${window.location.origin}/api/supabase → o Vite reescreve para /auth/v1/... e encaminha para o projeto Supabase.

Em produção, usa VITE_SUPABASE_URL direto.

loadEnv(mode, process.cwd(), '') carrega .env.local com prefixo vazio (aceita VITE_*).


src/lib/supabase.ts

import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.DEV
  ? `${window.location.origin}/api/supabase`
  : import.meta.env.VITE_SUPABASE_URL

const supabaseKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

if (!supabaseUrl || !supabaseKey) {
  console.error("❌ ERRO CRÍTICO: Variáveis do Supabase ausentes no .env.local")
}

export const supabase = createClient(supabaseUrl || '', supabaseKey || '')


src/index.css (impressão)

@import "tailwindcss";

@media print {
  body * { visibility: hidden; }
  .print-area, .print-area * { visibility: visible; }
  .print-area { position: absolute; left: 0; top: 0; width: 100%; padding: 20px; }
  .no-print { display: none !important; }
  @page { size: A4; margin: 10mm; }
}


src/main.tsx

import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import { AuthProvider } from './contexts/AuthContext'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <App />
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>,
)

package.json (resumo)

{
  "scripts": {
    "dev": "vite",
    "build": "tsc -b && vite build",
    "preview": "vite preview"
  },
  "dependencies": {
    "@supabase/supabase-js": "^2.45.0",
    "lucide-react": "^0.441.0",
    "react": "^18.3.1",
    "react-dom": "^18.3.1",
    "react-router-dom": "^6.26.0"
  },
  "devDependencies": {
    "@tailwindcss/vite": "^4.0.0",
    "@types/react": "^18.3.3",
    "@types/react-dom": "^18.3.0",
    "@vitejs/plugin-react": "^4.3.1",
    "tailwindcss": "^4.0.0",
    "typescript": "^5.5.3",
    "vite": "^5.4.0"
  }
}


---

### O que mudou em relação ao `Projeto.md` original

| Seção | Mudança |
|---|---|
| **Comanda (5 abas)** | Documentada a arquitetura por aba independente + regras por aba (Corte, Vinco removido, Couchê com formatos iguais a Cópia/AP) |
| **Estrutura** | Adicionado `.env.example` e anotado `vite.config.ts` validado |
| **Configuração de Ambiente** | Seção **nova** — proxy, `.env.local`, `.env.example`, `.gitignore`, códigos de referência |
| **Schema do Banco** | Seção **nova** — 6 tabelas mapeadas + flags de duplicatas/colunas mortas |
| **Correções aplicadas** | Seção **nova** — tabela com 9 correções desta sessão |
| **Dívidas técnicas** | Seção **nova** — priorizadas em 🔴/🟡/🟢 |
| **Roadmap** | Seção **nova** — 4 sprints com checkboxes |
| **Notas Importantes** | Ampliadas com segurança de chaves, regras de `key`, Vinco removido |
| **Checklist de validação** | Seção **nova** — 9 passos de teste |

Se quiser, no próximo passo eu ataco o **Sprint 1**: rodo as queries de constraints/RLS que faltaram e já entrego `supabase/migrations/0001_schema_inicial.sql` + `0002_rls_limpa.sql` + a decisão de mover `precosExemplo` para o banco. Para isso, preciso dos resultados dos blocos 2 e 3 (rowsecurity + pg_policies) e da confirmação sobre `produtos` vs `codigos_produtos`.













