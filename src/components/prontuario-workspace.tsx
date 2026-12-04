"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { AppNav } from "@/components/app-nav";
import { useProntuario } from "@/lib/prontuario-store";
import {
  SHIFT_LABELS,
  STAFF_ROLE_LABELS,
  type DailyRecord,
  type IncidentSeverity,
  type Resident,
  type RoutineChecklist,
  type ShiftType,
  type StaffMember,
  type UpsertDailyRecordInput,
} from "@/types/prontuario";

const SHIFTS: ShiftType[] = ["manha", "tarde", "noite"];

const SEVERITY_LABELS: Record<IncidentSeverity, string> = {
  leve: "Leve",
  moderada: "Moderada",
  alta: "Alta",
};

const SEVERITY_STYLES: Record<IncidentSeverity, string> = {
  leve: "border-amber-300 bg-amber-50 text-amber-900",
  moderada: "border-orange-300 bg-orange-50 text-orange-900",
  alta: "border-rose-300 bg-rose-50 text-rose-900",
};

function getTodayYmd(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatDateTimeBr(iso: string): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(parsed);
}

function getDefaultRoutine(): RoutineChecklist {
  return {
    bathCompleted: false,
    oralHygieneCompleted: true,
    mealsAccepted: "total",
    hydrationAdequate: true,
    hydrationMl: 800,
    medicationAdministered: true,
    mobilityAssisted: false,
    sleepQuality: "tranquilo",
    moodState: "estavel",
  };
}

interface SaveConfirmation {
  residentName: string;
  referenceDate: string;
  shift: ShiftType;
  authorName: string;
  authorRoleLabel: string;
  timestamp: string;
  nextResidentName?: string;
  wrappedRound?: boolean;
}

interface DailyRecordFormProps {
  resident: Resident;
  referenceDate: string;
  shift: ShiftType;
  existingRecord?: DailyRecord;
  currentStaff: StaffMember;
  nextResident?: Resident;
  onSave: (input: UpsertDailyRecordInput, advanceToNext: boolean) => void;
}

function DailyRecordForm({
  resident,
  referenceDate,
  shift,
  existingRecord,
  currentStaff,
  nextResident,
  onSave,
}: DailyRecordFormProps) {
  const initialRoutine = existingRecord?.routine ?? getDefaultRoutine();

  const [bathCompleted, setBathCompleted] = useState(
    initialRoutine.bathCompleted,
  );
  const [oralHygieneCompleted, setOralHygieneCompleted] = useState(
    initialRoutine.oralHygieneCompleted,
  );
  const [medicationAdministered, setMedicationAdministered] = useState(
    initialRoutine.medicationAdministered,
  );
  const [mobilityAssisted, setMobilityAssisted] = useState(
    initialRoutine.mobilityAssisted,
  );
  const [hydrationAdequate, setHydrationAdequate] = useState(
    initialRoutine.hydrationAdequate,
  );
  const [hydrationMl, setHydrationMl] = useState(
    initialRoutine.hydrationMl !== undefined
      ? String(initialRoutine.hydrationMl)
      : "",
  );
  const [mealsAccepted, setMealsAccepted] = useState<
    RoutineChecklist["mealsAccepted"]
  >(initialRoutine.mealsAccepted);
  const [sleepQuality, setSleepQuality] = useState<
    RoutineChecklist["sleepQuality"]
  >(initialRoutine.sleepQuality);
  const [moodState, setMoodState] = useState<RoutineChecklist["moodState"]>(
    initialRoutine.moodState,
  );

  const [diaperChangesCount, setDiaperChangesCount] = useState(
    existingRecord?.diaperChangesCount ?? 0,
  );
  const [diaperNotes, setDiaperNotes] = useState(
    existingRecord?.diaperNotes ?? "",
  );

  const [hasIncident, setHasIncident] = useState(
    existingRecord?.hasIncident ?? false,
  );
  const [incidentSeverity, setIncidentSeverity] = useState<IncidentSeverity>(
    existingRecord?.incidentSeverity ?? "leve",
  );
  const [incidentDescription, setIncidentDescription] = useState(
    existingRecord?.incidentDescription ?? "",
  );
  const [generalNotes, setGeneralNotes] = useState(
    existingRecord?.generalNotes ?? "",
  );

  function buildPayload(): UpsertDailyRecordInput {
    const parsedHydration = hydrationMl.trim()
      ? Number.parseInt(hydrationMl.trim(), 10)
      : undefined;

    return {
      id: existingRecord?.id,
      residentId: resident.id,
      referenceDate,
      shift,
      routine: {
        bathCompleted,
        oralHygieneCompleted,
        mealsAccepted,
        hydrationAdequate,
        hydrationMl:
          parsedHydration !== undefined && !Number.isNaN(parsedHydration)
            ? Math.max(0, parsedHydration)
            : undefined,
        medicationAdministered,
        mobilityAssisted,
        sleepQuality,
        moodState,
      },
      diaperChangesCount: Math.max(0, diaperChangesCount),
      diaperNotes: diaperNotes.trim() || undefined,
      hasIncident,
      incidentSeverity: hasIncident ? incidentSeverity : undefined,
      incidentDescription: hasIncident
        ? incidentDescription.trim() || undefined
        : undefined,
      generalNotes: generalNotes.trim() || undefined,
    };
  }

  function handleSubmitAndAdvance(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSave(buildPayload(), true);
  }

  function handleSaveOnly() {
    onSave(buildPayload(), false);
  }

  function adjustDiapers(delta: number) {
    setDiaperChangesCount((prev) => Math.max(0, Math.min(30, prev + delta)));
  }

  return (
    <form onSubmit={handleSubmitAndAdvance} className="space-y-6">
      {/* Checklist de rotina diária */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Checklist de rotina diária
            </h2>
            <p className="text-xs text-slate-500">
              Marque os cuidados realizados no turno {SHIFT_LABELS[shift]} de{" "}
              {referenceDate}.
            </p>
          </div>
          <span
            className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ${
              existingRecord
                ? "bg-teal-50 text-teal-800 ring-teal-600/20"
                : "bg-slate-100 text-slate-700 ring-slate-300/60"
            }`}
          >
            {existingRecord ? "Registro salvo (edição)" : "Novo lançamento"}
          </span>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {[
            {
              id: "chk-bath",
              label: "Banho realizado",
              checked: bathCompleted,
              onChange: setBathCompleted,
            },
            {
              id: "chk-oral",
              label: "Higiene oral",
              checked: oralHygieneCompleted,
              onChange: setOralHygieneCompleted,
            },
            {
              id: "chk-meds",
              label: "Medicação administrada",
              checked: medicationAdministered,
              onChange: setMedicationAdministered,
            },
            {
              id: "chk-mobility",
              label: "Mobilidade assistida / decúbito",
              checked: mobilityAssisted,
              onChange: setMobilityAssisted,
            },
            {
              id: "chk-hydration",
              label: "Hidratação adequada",
              checked: hydrationAdequate,
              onChange: setHydrationAdequate,
            },
          ].map((item) => (
            <label
              key={item.id}
              htmlFor={item.id}
              className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3.5 text-sm font-medium transition ${
                item.checked
                  ? "border-teal-500 bg-teal-50/70 text-teal-950"
                  : "border-slate-200 bg-slate-50/60 text-slate-700 hover:border-slate-300"
              }`}
            >
              <input
                id={item.id}
                type="checkbox"
                checked={item.checked}
                onChange={(event) => item.onChange(event.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-600"
              />
              <span>{item.label}</span>
            </label>
          ))}

          <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3">
            <label
              htmlFor="hydration-ml"
              className="block text-xs font-semibold text-slate-700"
            >
              Ingestão hídrica estimada (mL)
            </label>
            <input
              id="hydration-ml"
              type="number"
              min={0}
              max={5000}
              step={50}
              value={hydrationMl}
              onChange={(event) => setHydrationMl(event.target.value)}
              placeholder="Ex.: 900"
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-900 focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 focus:outline-none"
            />
          </div>
        </div>

        <div className="mt-4 grid gap-4 border-t border-slate-100 pt-4 sm:grid-cols-3">
          <div>
            <label
              htmlFor="meals-accepted"
              className="block text-xs font-semibold text-slate-700"
            >
              Aceitação alimentar
            </label>
            <select
              id="meals-accepted"
              value={mealsAccepted}
              onChange={(event) =>
                setMealsAccepted(
                  event.target.value as RoutineChecklist["mealsAccepted"],
                )
              }
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 focus:outline-none"
            >
              <option value="total">Total (aceitou bem)</option>
              <option value="parcial">Parcial</option>
              <option value="recusou">Recusou</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="sleep-quality"
              className="block text-xs font-semibold text-slate-700"
            >
              Qualidade do sono / repouso
            </label>
            <select
              id="sleep-quality"
              value={sleepQuality}
              onChange={(event) =>
                setSleepQuality(
                  event.target.value as RoutineChecklist["sleepQuality"],
                )
              }
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 focus:outline-none"
            >
              <option value="tranquilo">Tranquilo</option>
              <option value="interrompido">Interrompido</option>
              <option value="agitado">Agitado</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="mood-state"
              className="block text-xs font-semibold text-slate-700"
            >
              Humor / estado geral
            </label>
            <select
              id="mood-state"
              value={moodState}
              onChange={(event) =>
                setMoodState(
                  event.target.value as RoutineChecklist["moodState"],
                )
              }
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 focus:outline-none"
            >
              <option value="estavel">Estável</option>
              <option value="alegre">Alegre / participativo</option>
              <option value="sonolento">Sonolento</option>
              <option value="ansioso">Ansioso / agitado</option>
            </select>
          </div>
        </div>
      </section>

      {/* Controle ágil de fraldas */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Controle de fraldas utilizadas
            </h2>
            <p className="text-xs text-slate-500">
              Registre rapidamente a quantidade de trocas realizadas no turno.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => adjustDiapers(-1)}
              aria-label="Diminuir contagem de fraldas"
              className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-300 bg-slate-50 text-lg font-bold text-slate-800 transition hover:bg-slate-200"
            >
              −
            </button>
            <input
              id="diaper-count"
              aria-label="Quantidade de fraldas utilizadas"
              type="number"
              min={0}
              max={30}
              value={diaperChangesCount}
              onChange={(event) => {
                const parsed = Number.parseInt(event.target.value, 10);
                setDiaperChangesCount(
                  Number.isNaN(parsed) ? 0 : Math.max(0, Math.min(30, parsed)),
                );
              }}
              className="h-11 w-20 rounded-xl border border-slate-300 bg-white text-center text-lg font-bold text-slate-900 focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 focus:outline-none"
            />
            <button
              type="button"
              onClick={() => adjustDiapers(1)}
              aria-label="Aumentar contagem de fraldas"
              className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-700 text-lg font-bold text-white shadow-xs transition hover:bg-teal-800"
            >
              +
            </button>
          </div>
        </div>

        <div className="mt-4">
          <label
            htmlFor="diaper-notes"
            className="block text-xs font-semibold text-slate-700"
          >
            Observações sobre trocas / pele / eliminações (opcional)
          </label>
          <input
            id="diaper-notes"
            type="text"
            value={diaperNotes}
            onChange={(event) => setDiaperNotes(event.target.value)}
            placeholder="Ex.: Pele íntegra, creme barreira aplicado, diurese preservada..."
            className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 focus:outline-none"
          />
        </div>
      </section>

      {/* Intercorrências e observações gerais */}
      <section
        className={`rounded-2xl border p-5 shadow-xs transition sm:p-6 ${
          hasIncident
            ? "border-amber-300 bg-amber-50/40"
            : "border-slate-200 bg-white"
        }`}
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Intercorrências e evolução geral
            </h2>
            <p className="text-xs text-slate-500">
              Sinalize ocorrências clínicas ou comportamentais para destaque na
              passagem de plantão e histórico.
            </p>
          </div>

          <label
            htmlFor="has-incident-toggle"
            className={`inline-flex cursor-pointer items-center gap-2.5 rounded-xl border px-3.5 py-2 text-xs font-bold transition ${
              hasIncident
                ? "border-amber-400 bg-amber-100 text-amber-950"
                : "border-slate-300 bg-slate-50 text-slate-700 hover:bg-slate-100"
            }`}
          >
            <input
              id="has-incident-toggle"
              type="checkbox"
              checked={hasIncident}
              onChange={(event) => setHasIncident(event.target.checked)}
              className="h-4 w-4 rounded border-amber-400 text-amber-700 focus:ring-amber-600"
            />
            <span>Sinalizar intercorrência neste turno</span>
          </label>
        </div>

        {hasIncident && (
          <div className="mt-4 space-y-3 rounded-xl border border-amber-200 bg-white p-4">
            <div>
              <span className="block text-xs font-semibold text-slate-700">
                Gravidade da intercorrência
              </span>
              <div className="mt-2 flex flex-wrap gap-2">
                {(["leve", "moderada", "alta"] as IncidentSeverity[]).map(
                  (level) => (
                    <button
                      key={level}
                      type="button"
                      onClick={() => setIncidentSeverity(level)}
                      className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                        incidentSeverity === level
                          ? SEVERITY_STYLES[level]
                          : "border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
                      }`}
                    >
                      {SEVERITY_LABELS[level]}
                    </button>
                  ),
                )}
              </div>
            </div>

            <div>
              <label
                htmlFor="incident-description"
                className="block text-xs font-semibold text-slate-700"
              >
                Descrição da intercorrência e conduta adotada
              </label>
              <textarea
                id="incident-description"
                rows={3}
                value={incidentDescription}
                onChange={(event) => setIncidentDescription(event.target.value)}
                placeholder="Descreva o ocorrido, sinais observados, horário e conduta da equipe..."
                className="mt-1 w-full rounded-xl border border-amber-300 px-3 py-2 text-sm text-slate-900 focus:border-amber-600 focus:ring-2 focus:ring-amber-500/20 focus:outline-none"
              />
            </div>
          </div>
        )}

        <div className="mt-4">
          <label
            htmlFor="general-notes"
            className="block text-xs font-semibold text-slate-700"
          >
            Observações gerais da evolução
          </label>
          <textarea
            id="general-notes"
            rows={3}
            value={generalNotes}
            onChange={(event) => setGeneralNotes(event.target.value)}
            placeholder="Anote participação em atividades, visitas familiares, sinais vitais ou recados para o próximo turno..."
            className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 focus:outline-none"
          />
        </div>
      </section>

      {/* Rastreabilidade / Auditoria */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-600">
            Rastreabilidade e Auditoria do Registro
          </h2>
          <span className="text-xs font-medium text-slate-500">
            Carimbo automático pelo perfil ativo
          </span>
        </div>

        {existingRecord ? (
          <div className="mt-4 space-y-3">
            <div className="grid gap-3 text-xs sm:grid-cols-2">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <p className="font-semibold uppercase tracking-wide text-slate-500">
                  Criação do registro
                </p>
                <p className="mt-1 font-semibold text-slate-900">
                  {existingRecord.createdByName} (
                  {STAFF_ROLE_LABELS[existingRecord.createdByRole]})
                </p>
                <p className="mt-0.5 text-slate-600">
                  {formatDateTimeBr(existingRecord.createdAt)}
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <p className="font-semibold uppercase tracking-wide text-slate-500">
                  Última atualização
                </p>
                <p className="mt-1 font-semibold text-slate-900">
                  {existingRecord.updatedByName} (
                  {STAFF_ROLE_LABELS[existingRecord.updatedByRole]})
                </p>
                <p className="mt-0.5 text-slate-600">
                  {formatDateTimeBr(existingRecord.updatedAt)}
                </p>
              </div>
            </div>

            {existingRecord.auditTrail.length > 0 && (
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  Trilha de auditoria ({existingRecord.auditTrail.length}{" "}
                  evento(s))
                </p>
                <ul className="mt-2 space-y-2 text-xs">
                  {existingRecord.auditTrail.map((entry) => (
                    <li
                      key={entry.id}
                      className="flex flex-col gap-0.5 border-l-2 border-teal-500 pl-3 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div>
                        <span className="font-semibold text-slate-900">
                          {entry.authorName}
                        </span>{" "}
                        <span className="text-slate-500">
                          ({STAFF_ROLE_LABELS[entry.authorRole]})
                        </span>
                        <span className="text-slate-600">
                          {" "}
                          — {entry.summary}
                        </span>
                      </div>
                      <time className="shrink-0 font-mono text-[11px] text-slate-500">
                        {formatDateTimeBr(entry.timestamp)}
                      </time>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        ) : (
          <div className="mt-3 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-3.5 text-xs text-slate-600">
            Nenhum lançamento salvo ainda para{" "}
            <strong className="text-slate-800">
              {resident.preferredName ?? resident.fullName}
            </strong>{" "}
            no turno <strong>{SHIFT_LABELS[shift]}</strong> de{" "}
            <strong>{referenceDate}</strong>. Ao salvar, o sistema registrará
            automaticamente como autor{" "}
            <strong className="text-slate-900">{currentStaff.name}</strong> (
            {STAFF_ROLE_LABELS[currentStaff.role]}) com carimbo de data e hora.
          </div>
        )}
      </section>

      {/* Barra de ações com CTA principal em destaque */}
      <div className="sticky bottom-3 z-20 rounded-2xl border border-teal-200 bg-white/95 p-4 shadow-lg backdrop-blur">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="text-xs text-slate-600">
            <p className="font-semibold text-slate-900">
              Assinando como {currentStaff.name} (
              {STAFF_ROLE_LABELS[currentStaff.role]})
            </p>
            {nextResident && (
              <p className="text-slate-500">
                Próximo da fila:{" "}
                <strong className="text-slate-700">
                  {nextResident.preferredName ?? nextResident.fullName}
                </strong>{" "}
                ({nextResident.room})
              </p>
            )}
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <button
              type="button"
              onClick={handleSaveOnly}
              className="inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
            >
              Salvar registro atual
            </button>
            <button
              type="submit"
              className="inline-flex items-center justify-center rounded-xl bg-teal-700 px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-teal-800"
            >
              Salvar e avançar para o próximo residente →
            </button>
          </div>
        </div>
      </div>
    </form>
  );
}

export function ProntuarioWorkspace() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { currentStaff, residents, dailyRecords, upsertDailyRecord } =
    useProntuario();

  const [referenceDate, setReferenceDate] = useState<string>(getTodayYmd);
  const [shift, setShift] = useState<ShiftType>("manha");
  const [selectedResidentId, setSelectedResidentId] = useState<string | null>(
    null,
  );
  const [confirmation, setConfirmation] = useState<SaveConfirmation | null>(
    null,
  );

  const queryResidentId = searchParams.get("residentId");

  const resolvedResident =
    residents.find((res) => res.id === queryResidentId) ??
    residents.find((res) => res.id === selectedResidentId) ??
    residents[0];

  const activeIndex = resolvedResident
    ? residents.findIndex((res) => res.id === resolvedResident.id)
    : -1;

  const nextResident =
    residents.length > 1 && activeIndex >= 0
      ? residents[(activeIndex + 1) % residents.length]
      : undefined;

  const existingRecord = resolvedResident
    ? dailyRecords.find(
        (rec) =>
          rec.residentId === resolvedResident.id &&
          rec.referenceDate === referenceDate &&
          rec.shift === shift,
      )
    : undefined;

  function selectResident(residentId: string) {
    setSelectedResidentId(residentId);
    router.replace(`/prontuario?residentId=${encodeURIComponent(residentId)}`, {
      scroll: false,
    });
  }

  function handleSave(input: UpsertDailyRecordInput, advanceToNext: boolean) {
    if (!resolvedResident) return;
    const saved = upsertDailyRecord(input);

    let nextName: string | undefined;
    let wrappedRound = false;

    if (advanceToNext && nextResident) {
      wrappedRound = activeIndex === residents.length - 1;
      nextName = nextResident.preferredName ?? nextResident.fullName;
      selectResident(nextResident.id);
      if (typeof window !== "undefined") {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    }

    setConfirmation({
      residentName: resolvedResident.preferredName ?? resolvedResident.fullName,
      referenceDate: saved.referenceDate,
      shift: saved.shift,
      authorName: saved.updatedByName,
      authorRoleLabel: STAFF_ROLE_LABELS[saved.updatedByRole],
      timestamp: saved.updatedAt,
      nextResidentName: nextName,
      wrappedRound,
    });
  }

  function hasRecordForSlot(residentId: string): boolean {
    return dailyRecords.some(
      (rec) =>
        rec.residentId === residentId &&
        rec.referenceDate === referenceDate &&
        rec.shift === shift,
    );
  }

  if (!resolvedResident) {
    return (
      <div className="min-h-screen bg-slate-50 text-slate-900">
        <AppNav />
        <main className="mx-auto max-w-4xl px-4 py-12 text-center sm:px-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-xs">
            <h1 className="text-xl font-bold text-slate-900">
              Nenhum residente cadastrado
            </h1>
            <p className="mt-2 text-sm text-slate-600">
              Cadastre um residente para iniciar os lançamentos do prontuário
              diário.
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

  const hasAllergyAlert =
    Boolean(resolvedResident.allergies) &&
    !resolvedResident.allergies?.toLowerCase().includes("sem alergias");

  return (
    <div className="min-h-screen bg-slate-50 pb-12 text-slate-900">
      <AppNav />

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Prontuário Diário
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Selecione o residente, a data e o turno para registrar a rotina
              assistencial com auditoria automática.
            </p>
          </div>
          <Link
            href="/residentes"
            className="self-start text-xs font-semibold text-teal-700 hover:underline sm:self-auto"
          >
            + Cadastrar ou gerenciar residentes
          </Link>
        </div>

        {/* Feedback de confirmação após salvar */}
        {confirmation && (
          <div
            role="status"
            className="mt-5 flex flex-col gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-950 shadow-xs sm:flex-row sm:items-center sm:justify-between"
          >
            <div>
              <p className="font-bold">
                Prontuário de {confirmation.residentName} salvo com sucesso!
              </p>
              <p className="mt-0.5 text-xs text-emerald-900">
                Turno {SHIFT_LABELS[confirmation.shift]} ({confirmation.referenceDate}) •
                Registrado por <strong>{confirmation.authorName}</strong> (
                {confirmation.authorRoleLabel}) em{" "}
                {formatDateTimeBr(confirmation.timestamp)}.
                {confirmation.nextResidentName && (
                  <>
                    {" "}
                    Avançado para{" "}
                    <strong>{confirmation.nextResidentName}</strong>
                    {confirmation.wrappedRound
                      ? " (início de nova rodada da fila)."
                      : "."}
                  </>
                )}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setConfirmation(null)}
              className="self-start rounded-lg border border-emerald-300 bg-white px-2.5 py-1 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 sm:self-center"
            >
              Fechar
            </button>
          </div>
        )}

        {/* Barra de seleção rápida de residentes */}
        <section
          aria-label="Seleção rápida de residentes"
          className="mt-5 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Fila de residentes ({activeIndex + 1} de {residents.length})
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const prevIndex =
                    (activeIndex - 1 + residents.length) % residents.length;
                  selectResident(residents[prevIndex].id);
                }}
                className="rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                ← Anterior
              </button>
              <button
                type="button"
                onClick={() => {
                  if (nextResident) selectResident(nextResident.id);
                }}
                className="rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                Próximo →
              </button>
            </div>
          </div>

          <div className="mt-3 flex gap-2.5 overflow-x-auto pb-1">
            {residents.map((resident) => {
              const isSelected = resident.id === resolvedResident.id;
              const doneInSlot = hasRecordForSlot(resident.id);
              return (
                <button
                  key={resident.id}
                  type="button"
                  onClick={() => selectResident(resident.id)}
                  className={`flex shrink-0 items-center gap-2.5 rounded-xl border px-3 py-2 text-left transition ${
                    isSelected
                      ? "border-teal-600 bg-teal-50 ring-2 ring-teal-600/20"
                      : "border-slate-200 bg-slate-50/70 hover:border-slate-300 hover:bg-white"
                  }`}
                >
                  <Image
                    src={resident.avatarUrl}
                    alt={resident.fullName}
                    width={32}
                    height={32}
                    unoptimized
                    className="h-8 w-8 rounded-full border border-slate-200 bg-white object-cover"
                  />
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-bold text-slate-900">
                        {resident.preferredName ?? resident.fullName}
                      </span>
                      {doneInSlot && (
                        <span
                          title="Prontuário já preenchido nesta data e turno"
                          className="inline-block h-2 w-2 rounded-full bg-emerald-500"
                        />
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500">{resident.room}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Cartão de contexto do residente + data e turno */}
        <section className="mt-5 grid gap-5 lg:grid-cols-12">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-7">
            <div className="flex items-start gap-4">
              <Image
                src={resolvedResident.avatarUrl}
                alt={`Foto de ${resolvedResident.fullName}`}
                width={60}
                height={60}
                unoptimized
                className="h-15 w-15 shrink-0 rounded-full border border-slate-200 bg-slate-50 object-cover"
              />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg font-bold text-slate-900">
                    {resolvedResident.fullName}
                  </h2>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                    {resolvedResident.careLevel}
                  </span>
                </div>
                <p className="mt-0.5 text-xs font-semibold text-teal-800">
                  {resolvedResident.room} • {resolvedResident.age} anos
                </p>
                <p className="mt-2 text-xs leading-relaxed text-slate-600">
                  {resolvedResident.baseCondition}
                </p>
                <div className="mt-2.5">
                  <span
                    className={`inline-flex rounded-lg px-2.5 py-1 text-xs font-semibold ${
                      hasAllergyAlert
                        ? "bg-rose-50 text-rose-800 ring-1 ring-rose-600/20"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    Alergias:{" "}
                    {resolvedResident.allergies || "Sem alergias registradas"}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-5">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Data de referência e turno
            </h2>

            <div className="mt-3 space-y-3">
              <div>
                <label
                  htmlFor="reference-date"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Data do prontuário
                </label>
                <input
                  id="reference-date"
                  type="date"
                  value={referenceDate}
                  onChange={(event) => {
                    if (event.target.value) {
                      setReferenceDate(event.target.value);
                    }
                  }}
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 focus:outline-none"
                />
              </div>

              <div>
                <span className="block text-xs font-semibold text-slate-700">
                  Turno
                </span>
                <div className="mt-1.5 grid grid-cols-3 gap-2">
                  {SHIFTS.map((shiftOption) => {
                    const active = shift === shiftOption;
                    return (
                      <button
                        key={shiftOption}
                        type="button"
                        onClick={() => setShift(shiftOption)}
                        className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                          active
                            ? "border-teal-700 bg-teal-700 text-white shadow-xs"
                            : "border-slate-300 bg-slate-50 text-slate-700 hover:bg-slate-100"
                        }`}
                      >
                        {SHIFT_LABELS[shiftOption]}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Formulário de evolução diária (chaveado por residente+data+turno+versão) */}
        <div className="mt-6">
          <DailyRecordForm
            key={`${resolvedResident.id}:${referenceDate}:${shift}:${existingRecord?.updatedAt ?? "new"}`}
            resident={resolvedResident}
            referenceDate={referenceDate}
            shift={shift}
            existingRecord={existingRecord}
            currentStaff={currentStaff}
            nextResident={nextResident}
            onSave={handleSave}
          />
        </div>
      </main>
    </div>
  );
}
