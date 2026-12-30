# Projeto — Cópia & Arte Soluções Gráficas (PDV)

## Visão Geral
Sistema PDV (Ponto de Venda) para gráfica "Cópia & Arte Soluções Gráficas". Permite criar comandas de serviços, **gerar orçamentos**, receber pagamentos, gerar recibos imprimíveis, controlar caixa e gerenciar usuários.

**Stack:** Vite 8 + React 19 + TypeScript 7 + Tailwind CSS v4 + Supabase (Auth + Postgres + RLS) + lucide-react + react-router-dom 7 + oxlint.

---

## Perfis de acesso

| Perfil | Permissões |
|---|---|
| **Gerente** | Acesso total (comandas, orçamentos, usuários, recebimentos, relatórios, caixa) |
| **Caixa** | Comandas + orçamentos + recebimentos + relatórios |
| **Atendente** | Criação de comandas + criação/visualização de orçamentos |

---

## ✅ Funcionalidades Implementadas

### Autenticação
- Login com Supabase Auth (tela personalizada com identidade visual Cópia & Arte)
- Troca de senha obrigatória no primeiro acesso (`profiles.must_change_password`, default `true`)
- Proteção de rotas por perfil

### Dashboard
- Cards de ações (Nova Comanda, **Orçamentos**, **Orçamentos Salvos**, Gestão de Usuários, Códigos e Preços, Alterar Senha)
- Faturamento do dia (caixa/gerente)
- Abas: Aguardando Pagamento / Recebidas
- Modal de pagamento (Dinheiro, PIX, Cartão Crédito/Débito, A Faturar)
- Recibo imprimível por comanda
- **Fechamento de caixa** com relatório de itens, edição de código/titular e exportação
- **Relatório de caixa** (tela + impressão + CSV) exibe **fornecedor**, **custo** e **margem** dos itens terceirizados, com destaque visual (linha `bg-orange-50/40`) e bloco consolidado **"Resumo — Serviços Terceirizados"** no relatório impresso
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

### 🆕 Orçamentos (módulo novo)

Página de criação e gestão de orçamentos, com integração à tabela `codigos_produtos` e suporte a serviços terceirizados. Arquitetura espelhada na Comanda (feature modular em `src/features/orcamento/`).

**Páginas:**
- `/orcamentos` — criação de novo orçamento
- `/orcamentos-lista` — listagem, filtros, aprovação, cancelamento, impressão

**Estrutura de arquivos:**

| Camada | Arquivos |
|---|---|
| **Types** | `types.ts` — `StatusOrcamento`, `ItemOrcamento`, `NovoItemOrcamentoInput`, `Orcamento`, `ResumoOrcamento` |
| **Constants** | `constants/orcamento.ts` (`SERVICOS_FORNECEDOR`, `SUBOPCOES_SERVICO`, `OPCAO_PERSONALIZADO`, `STATUS_ORCAMENTO`, `FORMAS_PAGAMENTO`, `VALIDADE_PADRAO_DIAS`; reexporta `FORNECEDORES_ESPECIAL` e `CODIGO_TERCEIRIZADO` da Comanda) |
| **Utils** | `utils/calculos.ts` (`calcularResumo`, `gerarNumeroOrcamento`) |
| **Hooks** | `useOrcamentoForm`, `useNumeroOrcamento` |
| **Components** | `OrcamentoHeader`, `OrcamentoCliente`, `OrcamentoCondicoes`, `FormAdicaoItem`, `TabelaItens`, `ResumoFinanceiro` |

**Reutilização da Comanda:** `useCodigosProdutos`, `useEnterToNext`, `formatCurrency`, `parseCurrency`, `formatCurrencyInput`, `onlyDecimalChars`, `generateId` — todos importados de `src/features/comanda/`.

#### Fluxo de criação de orçamento

1. **Header** com número gerado automaticamente (`ORC-AAAA-NNNNN`), badge de status, botão "← Voltar" (navega para `/orcamentos-lista`), "Exportar PDF" e "Salvar Orçamento".
2. **Dados do cliente**: nome/razão social (obrigatório), telefone, e-mail.
3. **Validade e condições**: data de validade, forma de pagamento prevista, atendente responsável (readonly).
4. **Formulário unificado de adição** com duas abas:
   - **Serviço Padrão** — busca por código na tabela `codigos_produtos` (Enter preenche descrição + preço). Grid 12 colunas: Código (5) | Qtd (2) | Unit (2) | Subtotal (3).
   - **Serviços Terceirizados (Cód. 81)** — cascata Fornecedor → Tipo → Subopção → Qtd | Custo | Preço. Grid 12 colunas: Opção (5) | Qtd (2) | Custo (2) | Preço (3).
5. **Tabela de itens** com destaque laranja (`bg-orange-50/30` + borda lateral) para terceirizados. **Sem custos/margens visíveis na tabela** — apenas fornecedor e preço ao cliente.
6. **Resumo Financeiro** no rodapé com bloco consolidado **"Serviços Terceirizados"** exibindo preço ao cliente, custo fornecedor e margem (R$ + %). Visível apenas no PDV — **não vai para o PDF do cliente**.
7. Botões: "Aprovar e Converter em Comanda" e "Enviar por WhatsApp / E-mail".

#### Serviços Terceirizados no orçamento

**Menu por fornecedor** (`SERVICOS_FORNECEDOR`):

| Fornecedor | Opções |
|---|---|
| Zap Gráfica | Cartões, Panfletos, Banner Lona, Cartazes, Personalizado |
| Aster Gráfica | Cartões, Panfletos, Banner Lona, Cartazes, Personalizado |
| Cooperativa Digital | Cartões, Panfletos, Banner Lona, Cartazes, Personalizado |

**Subopções para "Cartões"** (`SUBOPCOES_SERVICO`):
- Apergaminhado 240g — Sem verniz
- Reciclato 240g — Sem verniz
- Couchê 250g — Hot stamping; laminação fosca frente e verso
- Couchê 250g — Laminação brilho frente
- Couchê 250g — Laminação fosca frente e verso
- Couchê 250g — Laminação soft touch frente e verso
- Personalizado

**Comportamento da cascata:**
- Select de tipo só habilita após escolher fornecedor.
- Trocar fornecedor reseta tipo e subopção.
- Escolher "Personalizado" (no tipo ou subopção) libera campo de descrição livre.
- Escolher opção fixa pré-preenche a descrição (editável).
- Margem calculada em tempo real; exibe "— (sem custo informado)" quando custo fica em branco.
- Botão "Adicionar" desabilitado até fornecedor + tipo + (subopção, se houver) + preço válidos.

**Código fixo:** todos os itens terceirizados saem com `codigo_servico = "81"` (`CODIGO_TERCEIRIZADO`).

#### Página de listagem (`/orcamentos-lista`)

- **Filtros**: busca por número/cliente + dropdown de status (Todos / Rascunho / Aprovado / Convertido / Cancelado).
- **Colunas**: Número, Cliente (nome + telefone), Data, Validade, Total, Status (badge colorido), Ações.
- **Ações por status**:
  - `rascunho`: 👁️ Ver detalhes, 🖨️ Imprimir, ✅ Aprovar, ❌ Cancelar
  - `aprovado`: 👁️ Ver detalhes, 🖨️ Imprimir, → Converter em Comanda
- **Botão "← Voltar"** no header (navega para `/`).
- **Modal de detalhes**: exibe itens com destaque laranja para terceirizados (incluindo fornecedor na tela do PDV).
- **Fallback defensivo**: se a FK `profiles` sumir (erro PGRST200), refaz a query sem o join para não quebrar a tela.

#### Impressão de orçamento (`PrintOrcamento.tsx`)

Componente de pré-visualização + `window.print()` automático. **Regras de privacidade aplicadas:**

| Campo | Tela PDV | Impressão cliente |
|---|---|---|
| Descrição do serviço | ✅ | ✅ |
| Quantidade | ✅ | ✅ |
| Valor unitário | ✅ | ✅ |
| Valor total | ✅ | ✅ |
| Nome do fornecedor | ✅ (laranja) | ❌ **Omitido** |
| Custo do fornecedor | ✅ (laranja) | ❌ **Omitido** |
| Margem | ✅ (laranja) | ❌ **Omitido** |
| Badge "Terceirizado" | ✅ | ❌ **Omitido** |
| Fundo laranja | ✅ | ❌ **Omitido** |

Layout A4 com cabeçalho da empresa, dados do cliente, tabela de itens, totais, observações e rodapé. CSS `@media print` oculta a barra de ações e ajusta margens.

### Serviços Terceirizados (aba "Impr. Especial" da Comanda)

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
- **"Personalizado"** vira input de texto em Formato/Gramatura/Tipo (Impressão, Plotagem, Digital) e no menu de serviços terceirizados (Orçamento)
- **Serviço Externo:** campo único de descrição (`colSpan` 3) + Unit. + Add
- **Ordem das opções:** sempre P&B primeiro, depois Cor
- **Cálculo automático** de total no carrinho e no resumo
- **Resumo** filtra campos vazios (não exibe `•` duplicado)
- **Código do produto:** busca por código (Enter no campo Código → busca → foco na Descrição → Qtd → Unit → Enter adiciona)
- **Navegação por abas** no formulário de adição de orçamento (Serviço Padrão / Serviços Terceirizados) com cores distintas (azul / laranja)
- **Grid 12 colunas unificado** nas duas abas de adição (5+2+2+3)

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

## 🗂️ Estrutura do Projeto (fiel ao disco)

```text
copiaearte-pdv/
├── index.html
├── package.json
├── package-lock.json
├── Projeto.md
├── README.md
├── public/
│   ├── favicon.svg
│   └── icons.svg
├── src/
│   ├── App.css
│   ├── App.tsx
│   ├── assets/
│   │   ├── hero.png
│   │   ├── logoCopia.png
│   │   ├── react.svg
│   │   └── vite.svg
│   ├── components/
│   │   ├── PrintComanda.tsx
│   │   ├── PrintOrcamento.tsx          # 🆕
│   │   └── PrintRelatorioCaixa.tsx
│   ├── contexts/
│   │   └── AuthContext.tsx
│   ├── features/
│   │   ├── comanda/
│   │   │   ├── components/
│   │   │   │   ├── CodigoProdutoBox.tsx
│   │   │   │   ├── ComandaHeader.tsx
│   │   │   │   ├── ResumoPanel.tsx
│   │   │   │   └── TabsNav.tsx
│   │   │   ├── constants/
│   │   │   │   ├── precos.ts
│   │   │   │   └── servicos.ts
│   │   │   ├── hooks/
│   │   │   │   ├── useCodigosProdutos.ts
│   │   │   │   ├── useComandaForm.ts
│   │   │   │   ├── useEnterToNext.ts
│   │   │   │   └── useLineItem.ts
│   │   │   ├── tabs/
│   │   │   │   ├── AcabamentoTab.tsx
│   │   │   │   ├── ImpressaoEspecialTab.tsx
│   │   │   │   ├── ImpressaoTab.tsx
│   │   │   │   ├── PapelariaTab.tsx
│   │   │   │   └── SimplesTab.tsx
│   │   │   ├── types.ts
│   │   │   └── utils/
│   │   │       ├── format.ts
│   │   │       └── id.ts
│   │   └── orcamento/                   # 🆕
│   │       ├── components/
│   │       │   ├── FormAdicaoItem.tsx
│   │       │   ├── OrcamentoCliente.tsx
│   │       │   ├── OrcamentoCondicoes.tsx
│   │       │   ├── OrcamentoHeader.tsx
│   │       │   ├── ResumoFinanceiro.tsx
│   │       │   └── TabelaItens.tsx
│   │       ├── constants/
│   │       │   └── orcamento.ts
│   │       ├── hooks/
│   │       │   ├── useNumeroOrcamento.ts
│   │       │   └── useOrcamentoForm.ts
│   │       ├── types.ts
│   │       └── utils/
│   │           └── calculos.ts
│   ├── index.css
│   ├── lib/
│   │   └── supabase.ts
│   ├── main.tsx
│   └── pages/
│       ├── CodigosPrecos.tsx
│       ├── Comanda.tsx
│       ├── Dashboard.tsx
│       ├── Login.tsx
│       ├── Orcamentos.tsx               # 🆕 (criação)
│       ├── OrcamentosLista.tsx          # 🆕 (listagem/gestão)
│       ├── TrocarSenha.tsx
│       └── Usuarios.tsx
├── tsconfig.app.json
├── tsconfig.json
├── tsconfig.node.json
├── vercel.json
├── vite.config.ts
├── .env.example        # versionado (modelo)
├── .env.local          # gitignored
└── .gitignore


Banco de Dados (Supabase)
Tabelas
Tabela
	
Uso
profiles
	
Perfis de usuário (nome, email, role, must_change_password)
comandas
	
Comandas de venda
comanda_itens
	
Itens da comanda (inclui fornecedor, custo_fornecedor)
caixas
	
Sessões de caixa (abertura/fechamento)
codigos_produtos
	
Tabela de códigos e preços (PK: codigo int)
produtos
	
Produtos legados (não usada no fluxo atual)
orcamentos 🆕
	
Orçamentos (PK: id uuid; numero unique ORC-AAAA-NNNNN)
orcamento_itens 🆕
	
Itens do orçamento (FK orcamento_id → orcamentos.id ON DELETE CASCADE)
Colunas de orcamentos
id, numero, cliente_nome, cliente_telefone, cliente_email, data_emissao, validade, forma_pagamento, subtotal, desconto, total, observacoes, status (rascunho/aprovado/convertido/cancelado), atendente_id (FK → profiles.id), created_at, updated_at.
Colunas de orcamento_itens
id, orcamento_id, ordem, codigo_servico, descricao, quantidade, valor_unitario, valor_total, fornecedor (nullable), custo_fornecedor (nullable), created_at.
RLS (Row Level Security)

    Função auxiliar public.get_user_role(uid) com SECURITY DEFINER (bypassa RLS da tabela profiles).
    SELECT: atendente vê os próprios; gerente/caixa veem todos.
    INSERT: qualquer autenticado cria com atendente_id = auth.uid().
    UPDATE: atendente só edita rascunhos próprios; gerente/caixa editam tudo.
    DELETE: apenas gerente.
    Itens seguem as mesmas regras via EXISTS no orçamento pai.

⚠️ Observação de integridade referencial
A FK orcamentos.atendente_id referencia public.profiles(id) (não auth.users), alinhando com o padrão de comandas.operador_id. Isso é necessário para o join select('*, profiles(nome)') funcionar no PostgREST. Se a FK apontar para auth.users, o query retorna erro PGRST200 ("Could not find a relationship between 'orcamentos' and 'profiles'").
Numeração de orçamentos
useNumeroOrcamento busca o maior numero do ano atual (LIKE 'ORC-YYYY-%') e incrementa. Formato: ORC-2026-00001.
🚀 Rotas (App.tsx)
Rota
	
Página
	
Acesso
/login
	
Login
	
público
/trocar-senha
	
TrocarSenha
	
autenticado com must_change_password=true
/
	
Dashboard
	
autenticado
/comanda
	
Comanda
	
atendente, gerente
/orcamentos 🆕
	
Orcamentos (criação)
	
todos os perfis
/orcamentos-lista 🆕
	
OrcamentosLista (gestão)
	
todos os perfis
/usuarios
	
Usuarios
	
gerente
/codigos-precos
	
CodigosPrecos
	
gerente

