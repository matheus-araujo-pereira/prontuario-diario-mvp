# Prontuário Diário MVP — Gestão Assistencial para Casas de Repouso (ILPI)

**Demo em produção (Vercel):** https://prontuario-diario-mvp.vercel.app  
**Healthcheck:** https://prontuario-diario-mvp.vercel.app/api/health

Aplicação web **mobile-first** de **prontuário diário, rotina assistencial e auditoria de evoluções** desenvolvida para **Instituições de Longa Permanência para Idosos (ILPIs / casas de repouso)**.

Construída com **Next.js 16 (App Router + Turbopack)**, **TypeScript (`strict`)**, **Tailwind CSS v4**, **jsPDF** e **Playwright E2E**, projetada para operar em **modo vitrine autossuficiente (`demo_vitrine`)** sem exigir banco externo ou variáveis de ambiente obrigatórias — mantendo a modelagem completa de referência para **PostgreSQL / Supabase** pronta para evolução em produção.

---

## Problema Resolvido

Casas de repouso frequentemente registram cuidados diários (banho, higiene, alimentação, hidratação, medicação, trocas de fraldas e intercorrências) em cadernos físicos ou planilhas soltas. Isso gera retrabalho na passagem de plantão, perda de histórico de consumo de fraldas, dificuldade de comprovar autoria e demora para consolidar relatórios exigidos por familiares, coordenação interna e fiscalização sanitária.

O **Prontuário Diário MVP** resolve esse fluxo com:
- **Registro ágil por turno** otimizado para celular/tablet durante a ronda assistencial.
- **Rastreabilidade automática** de quem criou e quem atualizou cada prontuário (nome, perfil e data/hora ISO).
- **Consolidação mensal instantânea e relatório PDF A4** pronto para conferência interna e fiscalização.

---

## Arquitetura em Modo Vitrine (`demo_vitrine`) + Referência Supabase

Este repositório foi estruturado deliberadamente para rodar **100% autossuficiente**:
- **Zero setup para demonstração e avaliação:** não exige banco de dados externo, serviços pagos ou arquivo `.env` para `dev`, `build`, `start` ou testes E2E (evitando bloqueios por pausas e cotas do plano gratuito do Supabase).
- **Persistência local resiliente:** os lançamentos e cadastros feitos durante a demonstração são salvos no `localStorage` do navegador (com fallback seguro em memória se indisponível) e podem ser redefinidos a qualquer momento com o botão **"Restaurar dados de demonstração"**.
- **Pronto para produção com Supabase:** o arquivo [`supabase/schema.sql`](./supabase/schema.sql) documenta o schema relacional completo (`profiles`, `residents`, `daily_records`), triggers de `updated_at`, políticas **RLS** por papel (`enfermeiro`, `cuidador`, `gestor`) e o bucket de Storage `resident-avatars`. As variáveis opcionais constam em [`.env.example`](./.env.example).

---

## Funcionalidades Implementadas

### 1. Perfis de Equipe e Auditoria Automática (`/login`)
- Acesso rápido sem senha para demonstrar os 3 perfis operacionais: **Enfermeiro(a)**, **Cuidador(a)** e **Gestor(a)**.
- Possibilidade de personalizar o nome do colaborador em demonstração.
- Barra de navegação compartilhada exibindo o colaborador ativo em todas as telas e gravando automaticamente **autor, perfil e carimbo de data/hora ISO** na trilha de auditoria (`auditTrail`) de cada criação ou edição.

### 2. Cadastro e Listagem de Residentes (`/residentes`)
- Listagem responsiva com avatar/foto, quarto/ala, idade, grau de cuidado (`Grau I`, `Grau II`, `Grau III`), observações clínicas, destaque visual para **alergias**, busca em tempo real e acesso direto ao prontuário (`/prontuario?residentId=<id>`).
- Formulário completo para cadastrar novos residentes com cálculo automático de idade pela data de nascimento e suporte a foto por **avatares SVG locais** (`public/avatars/`) ou **upload de imagem convertido em Data URL** com fallback automático seguro.

### 3. Prontuário Diário e Fluxo de Ronda (`/prontuario`)
- Fila interativa de residentes com indicador de quem já teve evolução salva no turno e suporte a `?residentId=`.
- Seleção de data de referência e turno (`Manhã`, `Tarde`, `Noite`).
- **Checklist de rotina diária:** banho, higiene oral, medicação, mobilidade assistida, hidratação (status + volume em mL), aceitação alimentar, qualidade do sono e humor.
- **Controle ágil de fraldas:** botões táteis `−` / `+`, entrada numérica direta e observações de pele/eliminações.
- **Intercorrências e observações gerais:** flag de alerta visual com classificação de gravidade (`Leve`, `Moderada`, `Alta`), descrição da conduta e evolução geral.
- **Rastreabilidade visível:** criação, última atualização e trilha completa de auditoria.
- **CTA em destaque "Salvar e avançar para o próximo residente":** persiste o lançamento com carimbo do colaborador ativo, exibe confirmação clara e já posiciona a tela no próximo residente da fila.

### 4. Histórico Mensal, Impressão e Exportação PDF (`/historico`)
- Seleção de residente, mês de referência (padrão mês corrente) e filtro **"Apenas registros com intercorrência"**.
- **Indicadores consolidados do mês:** total de evoluções, total de fraldas utilizadas, hidratação total/média (mL) e total de intercorrências.
- Listagem cronológica detalhada com rotina, fraldas, intercorrências e auditoria completa.
- **Exportação real em PDF (`prontuario-<residente>-<ano-mes>.pdf`)** gerada no client-side via `jspdf` com paginação automática, cabeçalho institucional, ficha do residente, métricas, lançamentos auditados e **bloco de conferência/assinatura**.
- **Regras `@media print`** em [`src/app/globals.css`](./src/app/globals.css) para impressão limpa direto do navegador.

---

## Mapa de Rotas

| Rota | Descrição |
| --- | --- |
| `/` | Página institucional mobile-first com resumo da demonstração, prévia dos residentes, indicador de perfil ativo e botão de restauração dos dados seed |
| `/login` | Seleção rápida de perfil (`enfermeiro`, `cuidador`, `gestor`) com personalização opcional de nome |
| `/residentes` | Listagem, busca e cadastro de residentes com foto/avatar e alertas de alergias |
| `/prontuario` | Lançamento diário por residente/data/turno com checklist, fraldas, intercorrências, auditoria e avanço automático na fila |
| `/historico` | Histórico mensal consolidado, métricas, filtro de intercorrências, impressão e exportação em PDF |
| `/api/health` | Healthcheck JSON (`200 OK`, `mode: "demo_vitrine"`, nome do projeto e timestamp ISO) |

---

## Stack Técnica

- **Framework:** Next.js 16.5 (App Router + Turbopack)
- **Linguagem:** TypeScript 5.9 (`strict: true`)
- **UI & Estilização:** Tailwind CSS v4 + regras `@media print`
- **Geração de PDF:** `jspdf` (importação dinâmica client-side)
- **Qualidade & Testes:** ESLint 9 (`eslint-config-next`), TypeScript (`tsc --noEmit`) e **Playwright E2E**
- **Banco de Referência:** PostgreSQL / Supabase ([`supabase/schema.sql`](./supabase/schema.sql))

---

## Como Executar Localmente

Pré-requisitos: **Node.js `>= 20.9`** e **npm**. Nenhuma variável de ambiente ou banco externo é necessário.

```bash
# 1. Instalar dependências
npm install

# 2. Executar em desenvolvimento (Turbopack)
npm run dev
# Acesse http://localhost:3000

# 3. Validar lint, tipagem e build de produção
npm run lint
npm run typecheck
npm run build

# 4. Rodar a suíte E2E com Playwright
# (na primeira execução em máquina nova, instale o Chromium com: npx playwright install chromium)
npm run test:e2e

# 5. Iniciar servidor de produção localmente
npm run start
```

### Fluxos cobertos pelo Playwright (`e2e/prontuario.spec.ts`)
1. Healthcheck `/api/health`, navegação em `/` e troca de perfis em `/login`.
2. Cadastro de novo residente em `/residentes` com verificação na listagem e persistência em `localStorage`.
3. Lançamento de prontuário diário em `/prontuario` (rotina, contador de fraldas, intercorrência moderada, auditoria) e fluxo **"Salvar e avançar para o próximo residente"**.
4. Consulta em `/historico`, filtro de intercorrências e validação do download real de arquivo `.pdf` (`%PDF-`) via **"Exportar relatório em PDF"**.

---

## Deploy na Vercel

Como o projeto opera de forma autossuficiente em modo `demo_vitrine`, o deploy na Vercel funciona **sem configurar nenhuma variável de ambiente obrigatória**.

### Opção 1 — Via painel da Vercel (conectando este repositório GitHub)
1. Acesse [vercel.com/new](https://vercel.com/new) e importe o repositório `matheus-araujo-pereira/prontuario-diario-mvp`.
2. Mantenha os presets detectados automaticamente para **Next.js** (`Build Command: npm run build`, `Output Directory: .next`).
3. Clique em **Deploy** (nenhuma variável de ambiente é obrigatória).

### Opção 2 — Via Vercel CLI
```bash
# Autenticar na sua conta Vercel (primeira vez)
npx vercel login

# Publicar diretamente em produção
npx vercel --prod --yes
```

---

## Evolução Opcional para Supabase em Produção

Quando desejar conectar o projeto a uma instância real do Supabase:
1. Execute [`supabase/schema.sql`](./supabase/schema.sql) no SQL Editor do Supabase para provisionar `profiles`, `residents`, `daily_records`, políticas RLS e o bucket `resident-avatars`.
2. Copie [`.env.example`](./.env.example) para `.env.local` (ou configure na Vercel) e informe `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
