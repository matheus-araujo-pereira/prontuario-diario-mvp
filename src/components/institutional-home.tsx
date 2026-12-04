"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { useProntuario } from "@/lib/prontuario-store";
import { STAFF_ROLE_LABELS, type StaffRole } from "@/types/prontuario";

const ROLE_BADGE_STYLES: Record<StaffRole, string> = {
  enfermeiro: "bg-teal-50 text-teal-800 ring-teal-600/20",
  cuidador: "bg-sky-50 text-sky-800 ring-sky-600/20",
  gestor: "bg-indigo-50 text-indigo-800 ring-indigo-600/20",
};

const HIGHLIGHTS = [
  {
    title: "Rastreabilidade e Auditoria Completa",
    description:
      "Cada lançamento ou edição grava automaticamente autor, perfil operacional (enfermeiro, cuidador ou gestor) e data/hora ISO em trilha de auditoria.",
    tag: "Auditoria",
  },
  {
    title: "Conferência e Fiscalização Ágeis",
    description:
      "Rotina de higiene, alimentação, hidratação, medicação, contagem de fraldas e intercorrências organizados por residente e turno para inspeções rápidas.",
    tag: "Fiscalização",
  },
  {
    title: "Modo Vitrine Autossuficiente",
    description:
      "Pronto para demonstração imediata com dados realistas do mês corrente, persistência opcional no navegador e restauração em um clique.",
    tag: "demo_vitrine",
  },
];

export function InstitutionalHome() {
  const {
    currentStaff,
    residents,
    dailyRecords,
    storageAvailable,
    resetDemoData,
  } = useProntuario();
  const [resetFeedback, setResetFeedback] = useState(false);

  const incidentCount = dailyRecords.filter((rec) => rec.hasIncident).length;
  const totalDiapers = dailyRecords.reduce(
    (sum, rec) => sum + rec.diaperChangesCount,
    0,
  );

  function handleResetDemo() {
    resetDemoData();
    setResetFeedback(true);
    window.setTimeout(() => {
      setResetFeedback(false);
    }, 3000);
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="flex items-center gap-3">
            <div
              aria-hidden="true"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-700 text-sm font-bold text-white shadow-sm"
            >
              PD
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-base font-bold tracking-tight text-slate-900">
                  Prontuário Diário
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-600/20">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  Modo Vitrine
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Gestão Assistencial e Evolução Diária • Casa de Repouso (ILPI)
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 sm:justify-end">
            <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5">
              <div className="text-left">
                <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">
                  Perfil ativo
                </p>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-slate-900">
                    {currentStaff.name}
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ${ROLE_BADGE_STYLES[currentStaff.role]}`}
                  >
                    {STAFF_ROLE_LABELS[currentStaff.role]}
                  </span>
                </div>
              </div>
            </div>

            <Link
              href="/login"
              className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
            >
              Trocar perfil
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
        <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
          <div className="grid gap-8 p-6 sm:p-10 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800 ring-1 ring-teal-700/15">
                Prontidão para Conferência, Auditoria e Fiscalização
              </div>

              <h1 className="mt-4 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
                Prontuário diário organizado, auditável e acessível para toda a
                equipe da casa de repouso.
              </h1>

              <p className="mt-4 text-base leading-relaxed text-slate-600">
                Centralize o acompanhamento de residentes por turno — higiene,
                alimentação, hidratação, medicação, controle de fraldas e
                intercorrências — com identificação clara de quem registrou ou
                atualizou cada evolução.
              </p>

              <div className="mt-7 flex flex-col gap-3 sm:flex-row">
                <Link
                  href="/prontuario"
                  className="inline-flex items-center justify-center rounded-xl bg-teal-700 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-800"
                >
                  Acessar Prontuário Diário
                </Link>
                <Link
                  href="/login"
                  className="inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-800 transition hover:bg-slate-50"
                >
                  Selecionar Perfil (/login)
                </Link>
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-500">
                <span>
                  Operando como{" "}
                  <strong className="text-slate-700">
                    {currentStaff.name}
                  </strong>{" "}
                  ({STAFF_ROLE_LABELS[currentStaff.role]})
                </span>
                <span>•</span>
                <span>
                  Persistência local:{" "}
                  <strong className="text-slate-700">
                    {storageAvailable ? "ativa no navegador" : "modo memória"}
                  </strong>
                </span>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-5">
                <div className="flex items-center justify-between">
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Resumo da Demonstração Ativa
                  </h2>
                  <span className="rounded-md bg-white px-2 py-0.5 text-[11px] font-medium text-slate-600 ring-1 ring-slate-200">
                    Mês corrente
                  </span>
                </div>

                <dl className="mt-4 grid grid-cols-2 gap-3">
                  <div className="rounded-xl border border-slate-200 bg-white p-3.5">
                    <dt className="text-xs font-medium text-slate-500">
                      Residentes ativos
                    </dt>
                    <dd className="mt-1 text-2xl font-bold text-slate-900">
                      {residents.length}
                    </dd>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-white p-3.5">
                    <dt className="text-xs font-medium text-slate-500">
                      Prontuários lançados
                    </dt>
                    <dd className="mt-1 text-2xl font-bold text-teal-700">
                      {dailyRecords.length}
                    </dd>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-white p-3.5">
                    <dt className="text-xs font-medium text-slate-500">
                      Intercorrências
                    </dt>
                    <dd className="mt-1 text-2xl font-bold text-amber-700">
                      {incidentCount}
                    </dd>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-white p-3.5">
                    <dt className="text-xs font-medium text-slate-500">
                      Trocas de fralda
                    </dt>
                    <dd className="mt-1 text-2xl font-bold text-slate-900">
                      {totalDiapers}
                    </dd>
                  </div>
                </dl>

                <div className="mt-4 rounded-xl border border-teal-100 bg-teal-50/70 p-3.5 text-xs leading-relaxed text-teal-900">
                  <strong>Pronto para auditoria:</strong> cada registro carrega
                  autoria, papel e histórico de alterações para conferência da
                  coordenação e fiscalização sanitária.
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="mt-8 grid gap-4 md:grid-cols-3">
          {HIGHLIGHTS.map((item) => (
            <article
              key={item.title}
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
            >
              <span className="inline-block rounded-md bg-slate-100 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-slate-600">
                {item.tag}
              </span>
              <h2 className="mt-3 text-base font-bold text-slate-900">
                {item.title}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                {item.description}
              </p>
            </article>
          ))}
        </section>

        <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Residentes carregados no ambiente vitrine
              </h2>
              <p className="text-sm text-slate-600">
                Base demonstrativa pré-populada com quartos, observações
                clínicas e histórico no mês atual.
              </p>
            </div>
            <Link
              href="/prontuario"
              className="text-sm font-semibold text-teal-700 hover:text-teal-800"
            >
              Abrir prontuário →
            </Link>
          </div>

          <ul className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {residents.map((resident) => (
              <li
                key={resident.id}
                className="flex items-start gap-3 rounded-xl border border-slate-200/90 bg-slate-50/60 p-3.5"
              >
                <Image
                  src={resident.avatarUrl}
                  alt={`Foto de ${resident.fullName}`}
                  width={44}
                  height={44}
                  unoptimized
                  className="h-11 w-11 shrink-0 rounded-full border border-slate-200 bg-white"
                />
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-slate-900">
                    {resident.preferredName ?? resident.fullName}
                  </p>
                  <p className="text-xs font-medium text-teal-700">
                    {resident.room} • {resident.careLevel}
                  </p>
                  <p className="mt-1 line-clamp-2 text-xs text-slate-600">
                    {resident.baseCondition}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <footer className="mt-8 flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-4 text-xs text-slate-600 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-3">
            <span>
              <strong>prontuario-diario-mvp</strong> • Modo{" "}
              <code>demo_vitrine</code>
            </span>
            <Link
              href="/api/health"
              className="font-semibold text-teal-700 underline-offset-2 hover:underline"
            >
              /api/health
            </Link>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {resetFeedback && (
              <span className="font-semibold text-emerald-700">
                Dados de demonstração restaurados!
              </span>
            )}
            <button
              type="button"
              onClick={handleResetDemo}
              className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
            >
              Restaurar dados de demonstração
            </button>
          </div>
        </footer>
      </main>
    </div>
  );
}
