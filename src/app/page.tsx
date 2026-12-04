import Link from "next/link";

const plannedRoutes = [
  {
    path: "/",
    description: "Painel inicial e seleção de residentes (em construção nos próximos ciclos)",
  },
  {
    path: "/residentes",
    description: "Cadastro e listagem de residentes com perfil e foto",
  },
  {
    path: "/residentes/[id]",
    description: "Prontuário diário do residente, rotina, fraldas e intercorrências",
  },
  {
    path: "/historico",
    description: "Histórico cronológico de evoluções diárias e filtros por data",
  },
  {
    path: "/api/health",
    description: "Verificação de saúde da aplicação e modo de execução ativo",
  },
];

export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-4xl flex-col justify-center px-6 py-16">
      <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm sm:p-10">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-600/20">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            Modo Vitrine Autossuficiente (demo_vitrine)
          </span>
          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
            Ciclo 1 — Base Inicial
          </span>
        </div>

        <h1 className="mt-5 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
          Prontuário Diário MVP
        </h1>

        <p className="mt-3 max-w-2xl text-base leading-relaxed text-slate-600">
          Aplicação de acompanhamento diário de residentes construída com Next.js
          (App Router), TypeScript e Tailwind CSS. Opera de forma autossuficiente
          em modo vitrine sem exigir banco de dados externo ou variáveis de
          ambiente obrigatórias, mantendo o schema relacional de referência para
          PostgreSQL/Supabase.
        </p>

        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            href="/api/health"
            className="inline-flex items-center rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-slate-800"
          >
            Verificar /api/health
          </Link>
        </div>

        <section className="mt-10 border-t border-slate-100 pt-8">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500">
            Mapa de Rotas Planejadas
          </h2>
          <ul className="mt-4 divide-y divide-slate-100 rounded-xl border border-slate-200">
            {plannedRoutes.map((route) => (
              <li
                key={route.path}
                className="flex flex-col gap-1 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <code className="text-sm font-semibold text-teal-700">
                  {route.path}
                </code>
                <span className="text-sm text-slate-600">
                  {route.description}
                </span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </main>
  );
}
