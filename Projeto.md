# Projeto — Cópia & Arte Soluções Gráficas (PDV)

## Visão Geral
Sistema PDV (Ponto de Venda) para gráfica "Cópia & Arte Soluções Gráficas". Permite criar comandas de serviços, receber pagamentos, gerar recibos imprimíveis, controlar caixa e gerenciar usuários.

**Stack:** Vite 8 + React 19 + TypeScript 7 + Tailwind CSS v4 + Supabase (Auth + Postgres + RLS) + lucide-react + react-router-dom 7 + oxlint.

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
- Cards de ações (Nova Comanda, Gestão de Usuários, Códigos e Preços, Alterar Senha)
- Faturamento do dia (caixa/gerente)
- Abas: Aguardando Pagamento / Recebidas
- Modal de pagamento (Dinheiro, PIX, Cartão Crédito/Débito, A Faturar)
- Recibo imprimível por comanda
- **Fechamento de caixa** com relatório de itens, edição de código/titular e exportação
- **Relatório de caixa** (tela + impressão + CSV) agora exibe **fornecedor**, **custo** e **margem** dos itens terceirizados, com destaque visual (linha `bg-orange-50/40`) e bloco consolidado **"Resumo — Serviços Terceirizados"** no relatório impresso
- **CSV** exporta 2 colunas novas: `Fornecedor` e `Custo Fornecedor`
- Histórico de caixas fechados (com Reimprimir e CSV por sessão)

### Comanda (6 abas independentes)

**Arquitetura (refatorada):** a página `Comanda.tsx` virou um orquestrador enxuto (~65 linhas). Toda a lógica vive em `src/features/comanda/`, coeso por domínio:

| Camada | Arquivos |
|---|---|
| **Types** | `types.ts` — `Categoria`, `CategoriaItem`, `ServicoConfig`, `CodigoProduto`, `ItemCarrinho`, `ItemEspecial`, `ItemPapelariaPersonalizado`, `PrecosMap`, `NovoItemInput`, `OnAddFn`, `OnKeyDownFn` |
| **Constants** | `constants/servicos.ts` (`SERVICOS_CONFIG`, `ACABAMENTO_*`, `FORNECEDORES_ESPECIAL`, `CODIGO_TERCEIRIZADO = 81`), `constants/precos.ts` (`PRECOS_FALLBACK`) |
| **Utils** | `utils/format.ts` (`formatCurrency`, `parseCurrency`, `formatCurrencyInput`, `onlyDigits`, `onlyDecimalChars`), `utils/id.ts` (`generateId` com `crypto.randomUUID`) |
| **Hooks** | `useEnterToNext`, `useCodigosProdutos`, `useLineItem`, `useComandaForm` |
| **Components** | `ComandaHeader`, `TabsNav`, `ResumoPanel`, `CodigoProdutoBox` |
| **Tabs** | 5 componentes de tab + `SimplesTab` reutilizada por Plotagem e Digital |

**Contrato de adição:** `NovoItemInput` (objeto nomeado, tipado) substitui a antiga assinatura posicional de 7 argumentos. Campos opcionais: `valorTotal` (sobrescreve `qtd × unitário`, usado em terceirizados), `custoFornecedor`, `fornecedor`, `codigoServico`.

**Enter navigation:** o hook `useEnterToNext` usa `data-enter-group` no container — não depende mais de `<table>`.

**Estado:** `useComandaForm` centraliza carrinho + cliente + salvar. Nenhuma chamada Supabase dentro dos componentes de tab.

**Removido:** `usePrecos.ts` (consultava a tabela legada `servicos_precos`, que não existe). Preços agora vêm direto de `PRECOS_FALLBACK`.

| Aba | Componente | Linha |
|---|---|---|
| Impressão | `ImpressaoTab` | `LinhaImpressao` (com Gramatura) |
| Plotagem | `SimplesTab` (`rotuloTipo="Tipo"`) | `LinhaSimples` |
| Acabamento | `AcabamentoTab` | `LinhaAcabamento` + `LinhaServicoExterno` |
| Digital | `SimplesTab` (`rotuloTipo="COR"`) | `LinhaSimples` |
| Papelaria | `PapelariaTab` | `LinhaPapelaria` + `LinhaPersonalizada` |
| **Impr. Especial** | `ImpressaoEspecialTab` | `CardEspecial` (terceirizados) |

### Serviços Terceirizados (aba "Impr. Especial")

Serviços prestados por terceiros. O atendente escolhe o fornecedor e descreve o serviço.

**Fornecedores fixos** (`FORNECEDORES_ESPECIAL`):
- Zap Gráfica
- Aster Gráfica
- Cooperativa Digital

**Layout:** cards empilhados (não tabela). Um card por serviço:
- Cabeçalho: `Serviço terceirizado #N` + badge `Cód. 81` (fixo) + botão remover
- **Fornecedor** (select)
- **Descrição do serviço** (input full width)
- Grid: **Quant.** | **Custo total (R$)** | **Preço cliente (R$)** | **Margem** (calculada)
- Botão `Adicionar à comanda` (desabilitado até 5 campos válidos)

**Margem:** calculada em tempo real como `preço − custo`, com % sobre o custo. Verde se positiva, vermelha se negativa. Exibida em caixa destacada (não editável).

**Código fixo:** todos os itens terceirizados saem com `codigo_servico = 81` (`CODIGO_TERCEIRIZADO`). Vai para o relatório de caixa, **não** é impresso no recibo do cliente (mesma convenção dos outros serviços).

**Persistência em `comanda_itens`:**
- `fornecedor` (novo) — nome do fornecedor
- `custo_fornecedor` (novo) — custo total pago ao fornecedor
- `servico_nome` — recebe a **descrição** (não o fornecedor)
- `valor_total` — preço ao cliente
- `valor_unitario` — derivado de `valor_total / quantidade`
- `codigo_servico` — `"81"`

**Resumo no rodapé da aba:** custo total, preço cliente e margem (só itens válidos).

### Comportamentos especiais
- **Enter avança para próximo campo** em todos os inputs/selects dentro do grupo (`data-enter-group`; ignora `<button>`)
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
│   ├── favicon.svg
│   └── icons.svg
├── src/
│   ├── assets/
│   │   ├── hero.png
│   │   ├── react.svg
│   │   └── vite.svg
│   ├── components/
│   │   ├── PrintComanda.tsx
│   │   └── PrintRelatorioCaixa.tsx
│   ├── contexts/
│   │   └── AuthContext.tsx
│   ├── features/
│   │   └── comanda/
│   │       ├── types.ts
│   │       ├── constants/
│   │       │   ├── servicos.ts
│   │       │   └── precos.ts
│   │       ├── utils/
│   │       │   ├── format.ts
│   │       │   └── id.ts
│   │       ├── hooks/
│   │       │   ├── useEnterToNext.ts
│   │       │   ├── useCodigosProdutos.ts
│   │       │   ├── useLineItem.ts
│   │       │   └── useComandaForm.ts
│   │       ├── components/
│   │       │   ├── ComandaHeader.tsx
│   │       │   ├── TabsNav.tsx
│   │       │   ├── ResumoPanel.tsx
│   │       │   └── CodigoProdutoBox.tsx
│   │       └── tabs/
│   │           ├── ImpressaoTab.tsx
│   │           ├── SimplesTab.tsx
│   │           ├── AcabamentoTab.tsx
│   │           ├── PapelariaTab.tsx
│   │           └── ImpressaoEspecialTab.tsx
│   ├── lib/
│   │   └── supabase.ts
│   ├── pages/
│   │   ├── CodigosPrecos.tsx
│   │   ├── Comanda.tsx
│   │   ├── Dashboard.tsx
│   │   ├── Login.tsx
│   │   ├── TrocarSenha.tsx
│   │   └── Usuarios.tsx
│   ├── App.tsx
│   ├── index.css
│   └── main.tsx
├── .env.example
├── .env.local
├── .gitignore
├── index.html
├── package.json
├── Projeto.md
├── tsconfig.json
├── tsconfig.node.json
└── vite.config.ts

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


---

## 📋 Resumo das edições feitas no doc

| Seção | Tipo |
|---|---|
| **Stack** | Atualizado para versões reais (Vite 8 / React 19 / TS 7 / router 7 / oxlint) |
| **Dashboard** | Ampliado com relatório de caixa (fornecedor, custo, margem) + CSV 2 colunas + histórico |
| **Comanda** | Reescrito: 6 abas (era 5), arquitetura refatorada em `features/comanda/` detalhada por camada, `NovoItemInput`, `data-enter-group`, remoção do `usePrecos` |
| **Serviços Terceirizados** | **Nova seção** — regras completas |
| **Estrutura** | Adicionada árvore `src/features/comanda/` + `src/components/` + `pages/CodigosPrecos.tsx` |
| **package.json (resumo)** | Sincronizado com o real |
| **Migração de banco** | **Nova seção** — `ALTER TABLE` |
| **Alterações desta sessão** | **Nova seção** — resumo executivo + tabela |
| **"O que mudou"** | Mantido + nota da sessão |


ALTER TABLE public.comanda_itens
  ADD COLUMN IF NOT EXISTS custo_fornecedor numeric DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS fornecedor text DEFAULT NULL;

COMMENT ON COLUMN public.comanda_itens.custo_fornecedor IS 'Custo total pago ao fornecedor (apenas categoria impressao_especial)';
COMMENT ON COLUMN public.comanda_itens.fornecedor IS 'Nome do fornecedor terceirizado (apenas categoria impressao_especial)';


package.json (resumo)
{
  "scripts": {
    "dev": "vite",
    "build": "tsc -b && vite build",
    "lint": "oxlint",
    "preview": "vite preview"
  },
  "dependencies": {
    "@supabase/supabase-js": "^2.120.0",
    "@tailwindcss/vite": "^4.3.5",
    "lucide-react": "^1.90.0",
    "react": "^19.3.1",
    "react-dom": "^19.3.1",
    "react-router-dom": "^7.18.7",
    "tailwindcss": "^4.3.5"
  },
  "devDependencies": {
    "@types/node": "^26.6.6",
    "@types/react": "^19.3.0",
    "@types/react-dom": "^19.3.0",
    "@vitejs/devtools": "^0.8.3",
    "@vitejs/devtools-rolldown": "^0.8.3",
    "@vitejs/devtools-vite": "^0.8.3",
    "@vitejs/plugin-react": "^6.3.0",
    "oxlint": "^1.94.0",
    "typescript": "~7.0.2",
    "vite": "^8.4.0"
  }
}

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






