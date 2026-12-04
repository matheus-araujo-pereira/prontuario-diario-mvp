# prontuario-diario-mvp

Sistema web de **prontuário diário e acompanhamento de residentes** voltado para equipes multidisciplinares (enfermeiros, cuidadores e gestores), construído com **Next.js (App Router)**, **TypeScript**, **Tailwind CSS** e **Turbopack**.

## Decisão Arquitetural: Modo Vitrine Autossuficiente (`demo_vitrine`)

Este MVP foi projetado para funcionar de forma **100% autossuficiente em modo vitrine/demonstração**, sem exigir banco de dados externo, serviços pagos ou variáveis de ambiente obrigatórias para `build`, `start`, `dev` ou execução de testes.

**Por que adotamos essa decisão?**
- **Limites do plano gratuito do Supabase:** projetos gratuitos no Supabase entram em pausa por inatividade e possuem cotas restritas de projetos ativos, armazenamento e conexões, o que pode quebrar demonstrações, portfólios e pipelines locais/CI.
- **Execução imediata (zero setup):** qualquer pessoa pode clonar o repositório, instalar dependências e rodar a aplicação localmente sem provisionar infraestrutura externa.
- **Pronto para evolução real:** toda a modelagem relacional de referência (`profiles`, `residents`, `daily_records`, políticas RLS e bucket `resident-avatars`) está documentada em [`supabase/schema.sql`](./supabase/schema.sql) e as variáveis opcionais de integração futura constam em [`.env.example`](./.env.example).

## Stack Técnica

- **Framework:** Next.js 16 (App Router + Turbopack)
- **Linguagem:** TypeScript (`strict: true`)
- **Estilização:** Tailwind CSS v4
- **Qualidade de código:** ESLint (`eslint-config-next`) e verificação de tipos (`tsc --noEmit`)
- **Modelagem de referência:** PostgreSQL / Supabase (`supabase/schema.sql`)

## Mapa de Rotas Planejadas

| Rota | Finalidade | Status |
| --- | --- | --- |
| `/` | Tela inicial, resumo do modo vitrine e acesso rápido ao painel de residentes | Base inicial (Ciclo 1) |
| `/api/health` | Endpoint `GET` de healthcheck retornando status `200`, `mode: "demo_vitrine"`, timestamp ISO e nome do projeto | Implementado (Ciclo 1) |
| `/residentes` | Listagem, busca e cadastro de residentes (com foto/avatar e nível de cuidado) | Planejado (próximos ciclos) |
| `/residentes/[id]` | Ficha do residente e lançamento do prontuário diário (rotina, contagem de fraldas e intercorrências) | Planejado (próximos ciclos) |
| `/historico` | Linha do tempo e filtros de evoluções diárias por residente, data e intercorrências | Planejado (próximos ciclos) |

## Estrutura Inicial do Projeto

```text
prontuario-diario-mvp/
├── .env.example                  # Variáveis opcionais de integração futura (não obrigatórias)
├── .gitignore                    # Regras para Node, Next.js, Playwright e ambiente local
├── eslint.config.mjs             # Configuração ESLint (Next.js + TypeScript)
├── next.config.ts                # Configuração Next.js
├── package.json                  # Dependências e scripts
├── postcss.config.mjs            # PostCSS com @tailwindcss/postcss
├── supabase/
│   └── schema.sql                # Schema PostgreSQL/Supabase (tabelas, RLS e bucket resident-avatars)
└── src/
    └── app/
        ├── api/
        │   └── health/
        │       └── route.ts      # GET /api/health
        ├── globals.css           # Estilos globais (Tailwind CSS v4)
        ├── layout.tsx            # Layout raiz (pt-BR)
        └── page.tsx              # Página inicial (Ciclo 1)
```

## Comandos de Execução Local

Pré-requisitos: **Node.js `>= 20.9`** e **npm** (nenhum arquivo `.env` ou banco externo é necessário).

```bash
# 1. Instalar dependências
npm install

# 2. Rodar em modo de desenvolvimento com Turbopack
npm run dev
# Acesse: http://localhost:3000
# Healthcheck: http://localhost:3000/api/health

# 3. Validar lint e tipagem
npm run lint
npm run typecheck

# 4. Gerar build de produção e iniciar servidor
npm run build
npm run start
```

## Referência de Banco de Dados (Opcional / Futuro)

Caso deseje conectar o projeto a uma instância real do Supabase no futuro:
1. Execute o script [`supabase/schema.sql`](./supabase/schema.sql) no SQL Editor do Supabase para criar as tabelas `profiles`, `residents` e `daily_records`, as políticas RLS e o bucket `resident-avatars`.
2. Copie `.env.example` para `.env.local` e preencha `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
