"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { DEMO_STAFF_DIRECTORY } from "@/lib/demo-data";
import { useProntuario } from "@/lib/prontuario-store";
import { STAFF_ROLE_LABELS, type StaffRole } from "@/types/prontuario";

interface RoleCardConfig {
  role: StaffRole;
  title: string;
  subtitle: string;
  responsibilities: string[];
  accentBorder: string;
  badgeClass: string;
  buttonClass: string;
}

const ROLE_CARDS: RoleCardConfig[] = [
  {
    role: "enfermeiro",
    title: "Enfermeiro(a)",
    subtitle: "Responsabilidade clínica, medicação e validação de evoluções",
    responsibilities: [
      "Lançamento e revisão de prontuários diários por turno",
      "Classificação e conduta em intercorrências clínicas",
      "Cadastro de residentes e supervisão da equipe assistencial",
    ],
    accentBorder: "border-teal-200 hover:border-teal-400",
    badgeClass: "bg-teal-50 text-teal-800 ring-teal-600/20",
    buttonClass: "bg-teal-700 hover:bg-teal-800 text-white",
  },
  {
    role: "cuidador",
    title: "Cuidador(a)",
    subtitle: "Rotina direta de higiene, alimentação, hidratação e fraldas",
    responsibilities: [
      "Registro rápido do checklist diário por turno (manhã, tarde, noite)",
      "Contagem de trocas de fralda e observações de bem-estar",
      "Sinalização imediata de intercorrências para a enfermagem",
    ],
    accentBorder: "border-sky-200 hover:border-sky-400",
    badgeClass: "bg-sky-50 text-sky-800 ring-sky-600/20",
    buttonClass: "bg-sky-700 hover:bg-sky-800 text-white",
  },
  {
    role: "gestor",
    title: "Gestor(a)",
    subtitle: "Governança, conferência de histórico e prontidão para fiscalização",
    responsibilities: [
      "Acompanhamento consolidado de residentes e evoluções do mês",
      "Auditoria de autoria, horários e histórico de alterações",
      "Conferência de intercorrências e indicadores operacionais",
    ],
    accentBorder: "border-indigo-200 hover:border-indigo-400",
    badgeClass: "bg-indigo-50 text-indigo-800 ring-indigo-600/20",
    buttonClass: "bg-indigo-700 hover:bg-indigo-800 text-white",
  },
];

export default function DemoLoginPage() {
  const router = useRouter();
  const { currentStaff, switchStaffProfile } = useProntuario();
  const [customName, setCustomName] = useState("");

  function handleSelectRole(role: StaffRole) {
    switchStaffProfile(role, customName);
    router.push("/prontuario");
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4 sm:px-6">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm font-semibold text-slate-700 transition hover:text-teal-700"
          >
            ← Voltar ao início
          </Link>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-600/20">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            Acesso Rápido • demo_vitrine
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
        <div className="max-w-2xl">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Escolha o perfil de demonstração
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-600 sm:text-base">
            Selecione um papel para entrar diretamente em{" "}
            <code className="rounded bg-slate-200/70 px-1.5 py-0.5 text-xs font-semibold text-slate-800">
              /prontuario
            </code>
            . O nome e o perfil escolhidos serão gravados automaticamente na
            trilha de auditoria de cada registro criado ou atualizado.
          </p>
        </div>

        <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex-1">
              <label
                htmlFor="demo-staff-name"
                className="block text-sm font-semibold text-slate-800"
              >
                Nome do colaborador na demonstração{" "}
                <span className="font-normal text-slate-500">(opcional)</span>
              </label>
              <p className="mt-0.5 text-xs text-slate-500">
                Deixe em branco para usar o colaborador padrão do cartão ou
                informe um nome personalizado para testar a rastreabilidade.
              </p>
              <div className="mt-2.5 flex gap-2">
                <input
                  id="demo-staff-name"
                  type="text"
                  value={customName}
                  onChange={(event) => setCustomName(event.target.value)}
                  placeholder={`Ex.: ${currentStaff.name}`}
                  maxLength={80}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 focus:outline-none"
                />
                {customName.trim().length > 0 && (
                  <button
                    type="button"
                    onClick={() => setCustomName("")}
                    className="shrink-0 rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-100"
                  >
                    Limpar
                  </button>
                )}
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-600 sm:max-w-xs">
              <p className="font-medium uppercase tracking-wide text-slate-500">
                Perfil atualmente ativo
              </p>
              <p className="mt-0.5 text-sm font-semibold text-slate-900">
                {currentStaff.name} • {STAFF_ROLE_LABELS[currentStaff.role]}
              </p>
            </div>
          </div>
        </section>

        <section
          aria-label="Perfis disponíveis"
          className="mt-6 grid gap-5 md:grid-cols-3"
        >
          {ROLE_CARDS.map((card) => {
            const defaultStaff = DEMO_STAFF_DIRECTORY.find(
              (item) => item.role === card.role,
            );
            const isActive = currentStaff.role === card.role;
            const previewName =
              customName.trim().length > 0
                ? customName.trim()
                : (defaultStaff?.name ?? card.title);

            return (
              <article
                key={card.role}
                className={`flex flex-col justify-between rounded-2xl border bg-white p-6 shadow-xs transition ${card.accentBorder} ${isActive ? "ring-2 ring-teal-600/20" : ""}`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${card.badgeClass}`}
                    >
                      {card.title}
                    </span>
                    {isActive && (
                      <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                        Ativo
                      </span>
                    )}
                  </div>

                  <h2 className="mt-4 text-lg font-bold text-slate-900">
                    {previewName}
                  </h2>
                  {defaultStaff?.registry && (
                    <p className="text-xs font-medium text-slate-500">
                      {defaultStaff.registry}
                    </p>
                  )}

                  <p className="mt-3 text-sm text-slate-600">{card.subtitle}</p>

                  <ul className="mt-4 space-y-2 border-t border-slate-100 pt-4 text-xs leading-relaxed text-slate-600">
                    {card.responsibilities.map((item) => (
                      <li key={item} className="flex items-start gap-2">
                        <span
                          aria-hidden="true"
                          className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-slate-400"
                        />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => handleSelectRole(card.role)}
                  className={`mt-6 inline-flex w-full items-center justify-center rounded-xl px-4 py-2.5 text-sm font-semibold shadow-xs transition ${card.buttonClass}`}
                >
                  Entrar como {card.title}
                </button>
              </article>
            );
          })}
        </section>

        <div className="mt-8 rounded-2xl border border-slate-200 bg-white/80 p-4 text-xs text-slate-600">
          <strong>Sem senha ou banco externo:</strong> este fluxo simula o
          contexto de autenticação de equipe para demonstração completa no
          navegador. Para integração real futura com Supabase Auth + RLS, veja{" "}
          <code>supabase/schema.sql</code>.
        </div>
      </main>
    </div>
  );
}
