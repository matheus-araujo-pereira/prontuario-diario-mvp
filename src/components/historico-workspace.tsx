"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { AppNav } from "@/components/app-nav";
import {
  buildMonthlySummary,
  exportMonthlyPdfReport,
  formatDateBr,
  formatDateTimeBr,
  formatMonthLabel,
  getCurrentYearMonth,
  sortRecordsChronologically,
} from "@/lib/pdf-report";
import { useProntuario } from "@/lib/prontuario-store";
import {
  SHIFT_LABELS,
  STAFF_ROLE_LABELS,
  type IncidentSeverity,
  type RoutineChecklist,
} from "@/types/prontuario";

const MEAL_LABELS: Record<RoutineChecklist["mealsAccepted"], string> = {
  total: "Total",
  parcial: "Parcial",
  recusou: "Recusou",
};

const SLEEP_LABELS: Record<RoutineChecklist["sleepQuality"], string> = {
  tranquilo: "Tranquilo",
  interrompido: "Interrompido",
  agitado: "Agitado",
};

const MOOD_LABELS: Record<RoutineChecklist["moodState"], string> = {
  estavel: "Estável",
  alegre: "Alegre",
  sonolento: "Sonolento",
  ansioso: "Ansioso",
};

const SEVERITY_BADGE: Record<IncidentSeverity, string> = {
  leve: "bg-amber-100 text-amber-900 ring-amber-600/20",
  moderada: "bg-orange-100 text-orange-900 ring-orange-600/20",
  alta: "bg-rose-100 text-rose-900 ring-rose-600/20",
};

const SEVERITY_LABEL: Record<IncidentSeverity, string> = {
  leve: "Leve",
  moderada: "Moderada",
  alta: "Alta",
};

interface ExportStatus {
  kind: "success" | "error";
  message: string;
}

export function HistoricoWorkspace() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { currentStaff, residents, dailyRecords } = useProntuario();

  const [selectedResidentId, setSelectedResidentId] = useState<string | null>(
    null,
  );
  const [referenceMonth, setReferenceMonth] = useState<string>(
    getCurrentYearMonth,
  );
  const [onlyIncidents, setOnlyIncidents] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [exportStatus, setExportStatus] = useState<ExportStatus | null>(null);

  const queryResidentId = searchParams.get("residentId");
  const activeResident =
    residents.find((res) => res.id === queryResidentId) ??
    residents.find((res) => res.id === selectedResidentId) ??
    residents[0];

  function handleResidentChange(nextId: string) {
    setSelectedResidentId(nextId);
    setExportStatus(null);
    router.replace(`/historico?residentId=${encodeURIComponent(nextId)}`, {
      scroll: false,
    });
  }

  if (!activeResident) {
    return (
      <div className="min-h-screen bg-slate-50 text-slate-900">
        <AppNav />
        <main className="mx-auto max-w-4xl px-4 py-12 text-center sm:px-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-xs">
            <h1 className="text-xl font-bold text-slate-900">
              Nenhum residente cadastrado
            </h1>
            <p className="mt-2 text-sm text-slate-600">
              Cadastre residentes para consultar o histórico mensal e gerar
              relatórios de conferência.
            </p>
            <Link
              href="/residentes"
              className="mt-5 inline-flex rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-800"
            >
              Ir para Residentes
            </Link>
          </div>
        </main>
      </div>
    );
  }

  const monthRecordsForResident = dailyRecords.filter(
    (record) =>
      record.residentId === activeResident.id &&
      record.referenceDate.startsWith(referenceMonth),
  );

  const visibleRecords = sortRecordsChronologically(
    onlyIncidents
      ? monthRecordsForResident.filter((record) => record.hasIncident)
      : monthRecordsForResident,
    "desc",
  );

  const summary = buildMonthlySummary(visibleRecords);
  const monthLabel = formatMonthLabel(referenceMonth);

  const hasAllergyAlert =
    Boolean(activeResident.allergies) &&
    !activeResident.allergies?.toLowerCase().includes("sem alergias");

  async function handleExportPdf() {
    if (!activeResident || isExporting) return;
    setIsExporting(true);
    setExportStatus(null);
    try {
      const fileName = await exportMonthlyPdfReport({
        resident: activeResident,
        referenceMonth,
        records: visibleRecords,
        summary,
        onlyIncidents,
        generatedBy: currentStaff,
      });
      setExportStatus({
        kind: "success",
        message: `Relatório PDF gerado e baixado: ${fileName}`,
      });
    } catch {
      setExportStatus({
        kind: "error",
        message:
          "Não foi possível gerar o PDF automaticamente. Tente novamente ou use o botão Imprimir.",
      });
    } finally {
      setIsExporting(false);
    }
  }

  function handlePrint() {
    if (typeof window !== "undefined") {
      window.print();
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 pb-12 text-slate-900">
      <AppNav />

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
        {/* Cabeçalho exclusivo de impressão */}
        <div className="print-only mb-4 hidden border-b-2 border-teal-700 pb-3">
          <p className="text-base font-bold text-slate-900">
            PRONTUÁRIO DIÁRIO — RELATÓRIO MENSAL DE EVOLUÇÃO ASSISTENCIAL
          </p>
          <p className="text-xs text-slate-600">
            Casa de Repouso (ILPI) • Período: {monthLabel} • Emitido por{" "}
            {currentStaff.name} ({STAFF_ROLE_LABELS[currentStaff.role]})
          </p>
        </div>

        {/* Título + Ações principais */}
        <div className="no-print flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Histórico e Relatório Mensal
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Consulte evoluções cronológicas por residente, audite alterações e
              exporte o relatório mensal em PDF para conferência interna e
              fiscalização.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-xs transition hover:bg-slate-100"
            >
              Imprimir
            </button>
            <button
              type="button"
              onClick={handleExportPdf}
              disabled={isExporting}
              className="inline-flex items-center justify-center rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isExporting
                ? "Gerando relatório PDF..."
                : "Exportar relatório em PDF"}
            </button>
          </div>
        </div>

        {/* Feedback da exportação PDF */}
        {exportStatus && (
          <div
            role="status"
            className={`no-print mt-4 flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-xs font-semibold ${
              exportStatus.kind === "success"
                ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                : "border-rose-200 bg-rose-50 text-rose-900"
            }`}
          >
            <span>{exportStatus.message}</span>
            <button
              type="button"
              onClick={() => setExportStatus(null)}
              className="rounded-lg border border-current/20 px-2 py-0.5 text-[11px] hover:bg-white/60"
            >
              Fechar
            </button>
          </div>
        )}

        {/* Controles de filtro */}
        <section
          aria-label="Filtros do histórico mensal"
          className="no-print mt-5 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5"
        >
          <div className="grid gap-4 md:grid-cols-12 md:items-end">
            <div className="md:col-span-5">
              <label
                htmlFor="history-resident-select"
                className="block text-xs font-semibold text-slate-700"
              >
                Residente
              </label>
              <select
                id="history-resident-select"
                value={activeResident.id}
                onChange={(event) => handleResidentChange(event.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-medium text-slate-900 focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 focus:outline-none"
              >
                {residents.map((resident) => (
                  <option key={resident.id} value={resident.id}>
                    {resident.fullName} — {resident.room}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-3">
              <label
                htmlFor="history-month-input"
                className="block text-xs font-semibold text-slate-700"
              >
                Mês de referência
              </label>
              <input
                id="history-month-input"
                type="month"
                value={referenceMonth}
                onChange={(event) => {
                  if (event.target.value) {
                    setReferenceMonth(event.target.value);
                    setExportStatus(null);
                  }
                }}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 focus:outline-none"
              />
            </div>

            <div className="md:col-span-4">
              <label
                htmlFor="filter-only-incidents"
                className={`flex cursor-pointer items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-xs font-semibold transition ${
                  onlyIncidents
                    ? "border-amber-400 bg-amber-50 text-amber-950"
                    : "border-slate-300 bg-slate-50 text-slate-700 hover:bg-slate-100"
                }`}
              >
                <input
                  id="filter-only-incidents"
                  type="checkbox"
                  checked={onlyIncidents}
                  onChange={(event) => {
                    setOnlyIncidents(event.target.checked);
                    setExportStatus(null);
                  }}
                  className="h-4 w-4 rounded border-slate-300 text-amber-700 focus:ring-amber-600"
                />
                <span>Apenas registros com intercorrência</span>
              </label>
            </div>
          </div>
        </section>

        {/* Ficha resumida do residente selecionado */}
        <section className="print-clean-surface print-avoid-break mt-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex items-start gap-4">
              <Image
                src={activeResident.avatarUrl}
                alt={`Foto de ${activeResident.fullName}`}
                width={56}
                height={56}
                unoptimized
                className="h-14 w-14 shrink-0 rounded-full border border-slate-200 bg-slate-50 object-cover"
              />
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg font-bold text-slate-900">
                    {activeResident.fullName}
                  </h2>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                    {activeResident.careLevel}
                  </span>
                  <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-semibold text-teal-800">
                    {monthLabel}
                  </span>
                </div>

                <p className="mt-0.5 text-xs font-semibold text-teal-800">
                  {activeResident.room} • {activeResident.age} anos
                </p>

                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                  {activeResident.baseCondition}
                </p>

                <div className="mt-2">
                  <span
                    className={`inline-flex rounded-lg px-2.5 py-1 text-xs font-semibold ${
                      hasAllergyAlert
                        ? "bg-rose-50 text-rose-800 ring-1 ring-rose-600/20"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    Alergias:{" "}
                    {activeResident.allergies || "Sem alergias registradas"}
                  </span>
                </div>
              </div>
            </div>

            <Link
              href={`/prontuario?residentId=${encodeURIComponent(activeResident.id)}`}
              className="no-print inline-flex shrink-0 items-center justify-center rounded-xl border border-teal-300 bg-teal-50 px-3.5 py-2 text-xs font-semibold text-teal-800 transition hover:bg-teal-100"
            >
              Lançar novo prontuário →
            </Link>
          </div>
        </section>

        {/* Indicadores resumidos do mês */}
        <section
          aria-label="Indicadores mensais do residente"
          className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4"
        >
          <div className="print-clean-surface rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <p className="text-xs font-semibold text-slate-500">
              Evoluções no mês
            </p>
            <p className="mt-1 text-2xl font-bold text-slate-900">
              {summary.totalRecords}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500">
              {onlyIncidents ? "filtradas por intercorrência" : "turnos registrados"}
            </p>
          </div>

          <div className="print-clean-surface rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <p className="text-xs font-semibold text-slate-500">
              Fraldas utilizadas
            </p>
            <p className="mt-1 text-2xl font-bold text-teal-700">
              {summary.totalDiapers}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500">
              trocas acumuladas no período
            </p>
          </div>

          <div className="print-clean-surface rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <p className="text-xs font-semibold text-slate-500">
              Hidratação (total / média)
            </p>
            <p className="mt-1 text-2xl font-bold text-sky-800">
              {summary.hydrationEntriesCount > 0
                ? `${summary.totalHydrationMl} mL`
                : "N/I"}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500">
              {summary.averageHydrationMl !== null
                ? `Média de ${summary.averageHydrationMl} mL por registro`
                : "Nenhum volume informado"}
            </p>
          </div>

          <div className="print-clean-surface rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <p className="text-xs font-semibold text-slate-500">
              Intercorrências
            </p>
            <p
              className={`mt-1 text-2xl font-bold ${
                summary.totalIncidents > 0 ? "text-amber-700" : "text-emerald-700"
              }`}
            >
              {summary.totalIncidents}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500">
              {summary.totalIncidents > 0
                ? "ocorrência(s) sinalizada(s)"
                : "nenhuma intercorrência no mês"}
            </p>
          </div>
        </section>

        {/* Listagem cronológica detalhada */}
        <section className="mt-6">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-bold text-slate-900">
              Registros cronológicos — {monthLabel}
            </h2>
            <span className="text-xs font-medium text-slate-500">
              {visibleRecords.length} registro(s) exibido(s)
            </span>
          </div>

          {visibleRecords.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
              <p className="text-sm font-semibold text-slate-700">
                Nenhum registro encontrado para {activeResident.preferredName ?? activeResident.fullName} em {monthLabel}
                {onlyIncidents ? " com filtro de intercorrências ativo" : ""}.
              </p>
              <div className="no-print mt-4 flex flex-wrap justify-center gap-3">
                {onlyIncidents && (
                  <button
                    type="button"
                    onClick={() => setOnlyIncidents(false)}
                    className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    Exibir todos os registros do mês
                  </button>
                )}
                <Link
                  href={`/prontuario?residentId=${encodeURIComponent(activeResident.id)}`}
                  className="rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800"
                >
                  Registrar evolução agora
                </Link>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {visibleRecords.map((record) => (
                <article
                  key={record.id}
                  className={`print-clean-surface print-avoid-break overflow-hidden rounded-2xl border bg-white shadow-xs ${
                    record.hasIncident ? "border-amber-300" : "border-slate-200"
                  }`}
                >
                  {/* Cabeçalho do registro */}
                  <div
                    className={`flex flex-wrap items-center justify-between gap-2 border-b px-5 py-3 ${
                      record.hasIncident
                        ? "border-amber-200 bg-amber-50/70"
                        : "border-slate-100 bg-slate-50/70"
                    }`}
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-slate-900">
                        {formatDateBr(record.referenceDate)}
                      </span>
                      <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-semibold text-slate-700 ring-1 ring-slate-200">
                        Turno: {SHIFT_LABELS[record.shift]}
                      </span>
                      <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-semibold text-teal-800 ring-1 ring-teal-600/20">
                        Fraldas: {record.diaperChangesCount}
                      </span>
                    </div>

                    {record.hasIncident ? (
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-bold ring-1 ${
                          SEVERITY_BADGE[record.incidentSeverity ?? "leve"]
                        }`}
                      >
                        Intercorrência:{" "}
                        {SEVERITY_LABEL[record.incidentSeverity ?? "leve"]}
                      </span>
                    ) : (
                      <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                        Sem intercorrência
                      </span>
                    )}
                  </div>

                  {/* Corpo do registro */}
                  <div className="space-y-4 p-5">
                    {/* Resumo de rotina */}
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                        Rotina assistencial
                      </p>
                      <div className="mt-2 flex flex-wrap gap-2 text-xs">
                        <span className="rounded-lg bg-slate-100 px-2.5 py-1 font-medium text-slate-800">
                          Banho: {record.routine.bathCompleted ? "Sim" : "Não"}
                        </span>
                        <span className="rounded-lg bg-slate-100 px-2.5 py-1 font-medium text-slate-800">
                          Higiene oral:{" "}
                          {record.routine.oralHygieneCompleted ? "Sim" : "Não"}
                        </span>
                        <span className="rounded-lg bg-slate-100 px-2.5 py-1 font-medium text-slate-800">
                          Medicação:{" "}
                          {record.routine.medicationAdministered
                            ? "Administrada"
                            : "Pendente"}
                        </span>
                        <span className="rounded-lg bg-slate-100 px-2.5 py-1 font-medium text-slate-800">
                          Mobilidade:{" "}
                          {record.routine.mobilityAssisted
                            ? "Assistida"
                            : "Autônoma"}
                        </span>
                        <span className="rounded-lg bg-slate-100 px-2.5 py-1 font-medium text-slate-800">
                          Alimentação:{" "}
                          {MEAL_LABELS[record.routine.mealsAccepted]}
                        </span>
                        <span className="rounded-lg bg-slate-100 px-2.5 py-1 font-medium text-slate-800">
                          Hidratação:{" "}
                          {record.routine.hydrationAdequate
                            ? "Adequada"
                            : "Baixa"}
                          {record.routine.hydrationMl !== undefined
                            ? ` (${record.routine.hydrationMl} mL)`
                            : ""}
                        </span>
                        <span className="rounded-lg bg-slate-100 px-2.5 py-1 font-medium text-slate-800">
                          Sono: {SLEEP_LABELS[record.routine.sleepQuality]}
                        </span>
                        <span className="rounded-lg bg-slate-100 px-2.5 py-1 font-medium text-slate-800">
                          Humor: {MOOD_LABELS[record.routine.moodState]}
                        </span>
                      </div>
                    </div>

                    {/* Fraldas */}
                    {record.diaperNotes && (
                      <div className="text-xs text-slate-700">
                        <strong className="text-slate-900">
                          Observações de fraldas / pele:
                        </strong>{" "}
                        {record.diaperNotes}
                      </div>
                    )}

                    {/* Intercorrência destacada */}
                    {record.hasIncident && (
                      <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 text-xs text-amber-950">
                        <p className="font-bold">
                          Intercorrência registrada (
                          {SEVERITY_LABEL[record.incidentSeverity ?? "leve"]}):
                        </p>
                        <p className="mt-1 leading-relaxed">
                          {record.incidentDescription ||
                            "Intercorrência sinalizada sem descrição detalhada."}
                        </p>
                      </div>
                    )}

                    {/* Observações gerais */}
                    {record.generalNotes && (
                      <div className="text-xs leading-relaxed text-slate-700">
                        <strong className="text-slate-900">
                          Observações gerais:
                        </strong>{" "}
                        {record.generalNotes}
                      </div>
                    )}

                    {/* Auditoria completa */}
                    <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3.5 text-xs">
                      <div className="grid gap-2 sm:grid-cols-2">
                        <div>
                          <span className="font-semibold text-slate-500">
                            Criado por:{" "}
                          </span>
                          <span className="font-semibold text-slate-900">
                            {record.createdByName} (
                            {STAFF_ROLE_LABELS[record.createdByRole]})
                          </span>
                          <span className="block text-[11px] text-slate-500">
                            {formatDateTimeBr(record.createdAt)}
                          </span>
                        </div>
                        <div>
                          <span className="font-semibold text-slate-500">
                            Última atualização:{" "}
                          </span>
                          <span className="font-semibold text-slate-900">
                            {record.updatedByName} (
                            {STAFF_ROLE_LABELS[record.updatedByRole]})
                          </span>
                          <span className="block text-[11px] text-slate-500">
                            {formatDateTimeBr(record.updatedAt)}
                          </span>
                        </div>
                      </div>

                      {record.auditTrail.length > 0 && (
                        <ul className="mt-2.5 space-y-1 border-t border-slate-200 pt-2 text-[11px] text-slate-600">
                          {record.auditTrail.map((entry) => (
                            <li
                              key={entry.id}
                              className="flex flex-col gap-0.5 sm:flex-row sm:items-center sm:justify-between"
                            >
                              <span>
                                <strong className="text-slate-800">
                                  {entry.authorName}
                                </strong>{" "}
                                ({STAFF_ROLE_LABELS[entry.authorRole]}):{" "}
                                {entry.summary}
                              </span>
                              <time className="shrink-0 font-mono text-[10px] text-slate-500">
                                {formatDateTimeBr(entry.timestamp)}
                              </time>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        {/* Bloco de conferência para impressão direta */}
        <section className="print-only print-avoid-break mt-8 hidden rounded-xl border border-slate-400 p-4 text-xs">
          <p className="font-bold text-slate-900">
            CONFERÊNCIA INTERNA E FISCALIZAÇÃO
          </p>
          <div className="mt-8 grid grid-cols-3 gap-6 text-center text-[11px] text-slate-700">
            <div className="border-t border-slate-500 pt-1">
              Responsável Técnico / Enfermagem
            </div>
            <div className="border-t border-slate-500 pt-1">
              Coordenação / Gestão ILPI
            </div>
            <div className="border-t border-slate-500 pt-1">
              Data de Conferência / Carimbo
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
