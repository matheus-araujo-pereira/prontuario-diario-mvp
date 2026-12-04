"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, type ChangeEvent, type FormEvent } from "react";
import { AppNav } from "@/components/app-nav";
import {
  getDeterministicResidentAvatar,
  LOCAL_AVATAR_POOL,
} from "@/lib/demo-data";
import { useProntuario } from "@/lib/prontuario-store";
import type { Resident } from "@/types/prontuario";

const PRESET_AVATARS = [
  { url: LOCAL_AVATAR_POOL[0], label: "Avatar 1" },
  { url: LOCAL_AVATAR_POOL[1], label: "Avatar 2" },
  { url: LOCAL_AVATAR_POOL[2], label: "Avatar 3" },
  { url: LOCAL_AVATAR_POOL[3], label: "Avatar 4" },
  { url: LOCAL_AVATAR_POOL[4], label: "Avatar 5" },
  { url: LOCAL_AVATAR_POOL[5], label: "Padrão" },
] as const;

const CARE_LEVEL_BADGE: Record<Resident["careLevel"], string> = {
  "Grau I": "bg-emerald-50 text-emerald-800 ring-emerald-600/20",
  "Grau II": "bg-amber-50 text-amber-800 ring-amber-600/20",
  "Grau III": "bg-rose-50 text-rose-800 ring-rose-600/20",
};

const MAX_UPLOAD_BYTES = 1.5 * 1024 * 1024; // 1.5 MB para manter persistência leve no navegador

function computeAgeFromBirthDate(birthDate: string): number | null {
  if (!birthDate) return null;
  const parts = birthDate.split("-").map(Number);
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) return null;

  const [year, month, day] = parts;
  const today = new Date();
  let age = today.getFullYear() - year;
  const monthDiff = today.getMonth() + 1 - month;
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < day)) {
    age -= 1;
  }
  return age >= 0 && age <= 130 ? age : null;
}

export default function ResidentsPage() {
  const { residents, dailyRecords, addResident } = useProntuario();

  const [searchQuery, setSearchQuery] = useState("");
  const [fullName, setFullName] = useState("");
  const [preferredName, setPreferredName] = useState("");
  const [room, setRoom] = useState("");
  const [ageInput, setAgeInput] = useState("");
  const [birthDateInput, setBirthDateInput] = useState("");
  const [careLevel, setCareLevel] = useState<Resident["careLevel"]>("Grau II");
  const [allergies, setAllergies] = useState("");
  const [baseCondition, setBaseCondition] = useState("");
  const [selectedPresetAvatar, setSelectedPresetAvatar] = useState<string>(
    LOCAL_AVATAR_POOL[0],
  );
  const [uploadedAvatarDataUrl, setUploadedAvatarDataUrl] = useState<
    string | null
  >(null);
  const [uploadStatus, setUploadStatus] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [createdFeedback, setCreatedFeedback] = useState<Resident | null>(null);

  const previewAvatar = uploadedAvatarDataUrl || selectedPresetAvatar;

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredResidents = residents.filter((resident) => {
    if (!normalizedQuery) return true;
    const haystack = [
      resident.fullName,
      resident.preferredName ?? "",
      resident.room,
      resident.baseCondition,
      resident.allergies ?? "",
      resident.careLevel,
    ]
      .join(" ")
      .toLowerCase();
    return haystack.includes(normalizedQuery);
  });

  function getRecordCountForResident(residentId: string): number {
    return dailyRecords.filter((rec) => rec.residentId === residentId).length;
  }

  function handleBirthDateChange(value: string) {
    setBirthDateInput(value);
    const calculated = computeAgeFromBirthDate(value);
    if (calculated !== null) {
      setAgeInput(String(calculated));
    }
  }

  function handleFileUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    setUploadStatus(null);

    if (!file) {
      return;
    }

    if (!file.type.startsWith("image/")) {
      setUploadedAvatarDataUrl(null);
      setUploadStatus(
        "Arquivo inválido. Usando o avatar preset selecionado como fallback.",
      );
      return;
    }

    if (file.size > MAX_UPLOAD_BYTES) {
      setUploadedAvatarDataUrl(null);
      setUploadStatus(
        "Imagem maior que 1,5 MB. Usando o avatar preset selecionado como fallback.",
      );
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string" && reader.result.startsWith("data:image/")) {
        setUploadedAvatarDataUrl(reader.result);
        setUploadStatus(`Foto "${file.name}" carregada em modo vitrine.`);
      } else {
        setUploadedAvatarDataUrl(null);
        setUploadStatus(
          "Não foi possível converter a imagem. Usando avatar preset como fallback.",
        );
      }
    };
    reader.onerror = () => {
      setUploadedAvatarDataUrl(null);
      setUploadStatus(
        "Falha ao ler o arquivo. Usando avatar preset como fallback.",
      );
    };
    reader.readAsDataURL(file);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    const trimmedName = fullName.trim();
    const trimmedRoom = room.trim();

    if (trimmedName.length < 3) {
      setFormError("Informe o nome completo do residente (mínimo 3 caracteres).");
      return;
    }

    if (trimmedRoom.length < 2) {
      setFormError("Informe o quarto ou ala do residente.");
      return;
    }

    const parsedAge = ageInput.trim()
      ? Number.parseInt(ageInput.trim(), 10)
      : computeAgeFromBirthDate(birthDateInput);

    if (
      parsedAge === null ||
      Number.isNaN(parsedAge) ||
      parsedAge < 1 ||
      parsedAge > 130
    ) {
      setFormError("Informe uma idade válida ou selecione a data de nascimento.");
      return;
    }

    const avatarToUse =
      uploadedAvatarDataUrl ||
      selectedPresetAvatar ||
      getDeterministicResidentAvatar(trimmedName);

    const created = addResident({
      fullName: trimmedName,
      preferredName: preferredName.trim() || undefined,
      room: trimmedRoom,
      age: parsedAge,
      careLevel,
      allergies: allergies.trim() || undefined,
      baseCondition:
        baseCondition.trim() ||
        "Acompanhamento de rotina assistencial sem observações adicionais.",
      avatarUrl: avatarToUse,
    });

    setCreatedFeedback(created);
    setFullName("");
    setPreferredName("");
    setRoom("");
    setAgeInput("");
    setBirthDateInput("");
    setCareLevel("Grau II");
    setAllergies("");
    setBaseCondition("");
    setUploadedAvatarDataUrl(null);
    setUploadStatus(null);
    setSelectedPresetAvatar(getDeterministicResidentAvatar(residents.length + 1));
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <AppNav />

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Residentes
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Visualize os residentes cadastrados, confira alertas de alergias e
              abra diretamente o prontuário diário de cada pessoa atendida.
            </p>
          </div>
          <div className="inline-flex items-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 sm:self-auto">
            <span>Total cadastrado:</span>
            <span className="rounded-md bg-teal-50 px-2 py-0.5 text-teal-800">
              {residents.length}
            </span>
          </div>
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-12 lg:items-start">
          {/* Coluna de listagem de residentes */}
          <section className="space-y-4 lg:col-span-7">
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
              <label htmlFor="resident-search" className="sr-only">
                Buscar residente por nome, quarto ou observação
              </label>
              <input
                id="resident-search"
                type="search"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="Buscar por nome, quarto/ala, alergia ou condição..."
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:bg-white focus:ring-2 focus:ring-teal-600/20 focus:outline-none"
              />
            </div>

            {filteredResidents.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
                <p className="text-sm font-semibold text-slate-700">
                  Nenhum residente encontrado para &ldquo;{searchQuery}&rdquo;.
                </p>
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="mt-3 text-xs font-semibold text-teal-700 hover:underline"
                >
                  Limpar filtro
                </button>
              </div>
            ) : (
              <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
                {filteredResidents.map((resident) => {
                  const recordsCount = getRecordCountForResident(resident.id);
                  const hasAllergyAlert =
                    Boolean(resident.allergies) &&
                    !resident.allergies
                      ?.toLowerCase()
                      .includes("sem alergias");

                  return (
                    <li
                      key={resident.id}
                      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-teal-300"
                    >
                      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                        <div className="flex items-start gap-3.5">
                          <Image
                            src={resident.avatarUrl}
                            alt={`Avatar de ${resident.fullName}`}
                            width={56}
                            height={56}
                            unoptimized
                            className="h-14 w-14 shrink-0 rounded-full border border-slate-200 bg-slate-50 object-cover"
                          />
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <h2 className="text-base font-bold text-slate-900">
                                {resident.fullName}
                              </h2>
                              <span
                                className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ${CARE_LEVEL_BADGE[resident.careLevel]}`}
                              >
                                {resident.careLevel}
                              </span>
                            </div>

                            {resident.preferredName && (
                              <p className="text-xs font-medium text-slate-500">
                                Como gosta de ser chamado(a):{" "}
                                <span className="text-slate-700">
                                  {resident.preferredName}
                                </span>
                              </p>
                            )}

                            <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium text-slate-600">
                              <span className="text-teal-800">
                                {resident.room}
                              </span>
                              <span>•</span>
                              <span>{resident.age} anos</span>
                              <span>•</span>
                              <span>
                                {recordsCount} prontuário(s) registrado(s)
                              </span>
                            </div>
                          </div>
                        </div>

                        <Link
                          href={`/prontuario?residentId=${encodeURIComponent(resident.id)}`}
                          className="inline-flex shrink-0 items-center justify-center rounded-xl bg-teal-700 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-teal-800"
                        >
                          Abrir prontuário →
                        </Link>
                      </div>

                      <div className="mt-4 space-y-2 border-t border-slate-100 pt-3.5 text-xs">
                        <p className="leading-relaxed text-slate-600">
                          <strong className="text-slate-800">
                            Observações base:
                          </strong>{" "}
                          {resident.baseCondition}
                        </p>

                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`inline-flex items-center rounded-lg px-2.5 py-1 font-semibold ${
                              hasAllergyAlert
                                ? "bg-rose-50 text-rose-800 ring-1 ring-rose-600/20"
                                : "bg-slate-100 text-slate-600"
                            }`}
                          >
                            Alergias:{" "}
                            {resident.allergies || "Sem alergias registradas"}
                          </span>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          {/* Coluna de cadastro de novo residente */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6 lg:sticky lg:top-24 lg:col-span-5">
            <h2 className="text-lg font-bold text-slate-900">
              Cadastrar novo residente
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-500">
              O cadastro é salvo imediatamente no ambiente vitrine e já fica
              disponível na fila de evolução do prontuário diário.
            </p>

            {createdFeedback && (
              <div
                role="status"
                className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs text-emerald-900"
              >
                <p className="font-semibold">
                  Residente &ldquo;{createdFeedback.fullName}&rdquo; cadastrado(a)
                  com sucesso!
                </p>
                <Link
                  href={`/prontuario?residentId=${encodeURIComponent(createdFeedback.id)}`}
                  className="mt-2 inline-flex font-semibold text-teal-800 underline underline-offset-2 hover:text-teal-900"
                >
                  Iniciar prontuário de {createdFeedback.preferredName ?? createdFeedback.fullName} →
                </Link>
              </div>
            )}

            {formError && (
              <div
                role="alert"
                className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-semibold text-rose-800"
              >
                {formError}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              {/* Foto / Avatar */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                <div className="flex items-center gap-3.5">
                  <Image
                    src={previewAvatar}
                    alt="Prévia do avatar do residente"
                    width={52}
                    height={52}
                    unoptimized
                    className="h-13 w-13 shrink-0 rounded-full border border-slate-300 bg-white object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-slate-800">
                      Foto ou avatar do residente
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Escolha um avatar preset abaixo ou envie uma foto local.
                    </p>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap gap-2">
                  {PRESET_AVATARS.map((preset) => {
                    const selected =
                      !uploadedAvatarDataUrl &&
                      selectedPresetAvatar === preset.url;
                    return (
                      <button
                        key={preset.url}
                        type="button"
                        onClick={() => {
                          setUploadedAvatarDataUrl(null);
                          setSelectedPresetAvatar(preset.url);
                          setUploadStatus(null);
                        }}
                        aria-label={`Selecionar ${preset.label}`}
                        className={`rounded-full p-0.5 transition ${
                          selected
                            ? "ring-2 ring-teal-600 ring-offset-2"
                            : "opacity-80 hover:opacity-100"
                        }`}
                      >
                        <Image
                          src={preset.url}
                          alt={preset.label}
                          width={34}
                          height={34}
                          unoptimized
                          className="h-8.5 w-8.5 rounded-full border border-slate-200 bg-white"
                        />
                      </button>
                    );
                  })}
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <label className="inline-flex cursor-pointer items-center rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100">
                    Enviar foto (opcional)
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleFileUpload}
                      className="sr-only"
                    />
                  </label>

                  {uploadedAvatarDataUrl && (
                    <button
                      type="button"
                      onClick={() => {
                        setUploadedAvatarDataUrl(null);
                        setUploadStatus(null);
                      }}
                      className="text-xs font-semibold text-slate-600 hover:text-rose-700"
                    >
                      Remover foto enviada
                    </button>
                  )}
                </div>

                {uploadStatus && (
                  <p className="mt-2 text-[11px] font-medium text-slate-600">
                    {uploadStatus}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="res-full-name"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Nome completo *
                </label>
                <input
                  id="res-full-name"
                  type="text"
                  required
                  value={fullName}
                  onChange={(event) => setFullName(event.target.value)}
                  placeholder="Ex.: Benedito Augusto da Silva"
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 focus:outline-none"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="res-preferred-name"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Nome social / apelido
                  </label>
                  <input
                    id="res-preferred-name"
                    type="text"
                    value={preferredName}
                    onChange={(event) => setPreferredName(event.target.value)}
                    placeholder="Ex.: Seu Benedito"
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="res-room"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Quarto / Ala *
                  </label>
                  <input
                    id="res-room"
                    type="text"
                    required
                    value={room}
                    onChange={(event) => setRoom(event.target.value)}
                    placeholder="Ex.: Quarto 112 • Leito A"
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label
                    htmlFor="res-age"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Idade *
                  </label>
                  <input
                    id="res-age"
                    type="number"
                    min={1}
                    max={130}
                    value={ageInput}
                    onChange={(event) => setAgeInput(event.target.value)}
                    placeholder="82"
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="res-birthdate"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Ou nascimento
                  </label>
                  <input
                    id="res-birthdate"
                    type="date"
                    value={birthDateInput}
                    onChange={(event) =>
                      handleBirthDateChange(event.target.value)
                    }
                    className="mt-1 w-full rounded-xl border border-slate-300 px-2.5 py-2 text-xs text-slate-900 focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="res-care-level"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Nível de cuidado
                  </label>
                  <select
                    id="res-care-level"
                    value={careLevel}
                    onChange={(event) =>
                      setCareLevel(event.target.value as Resident["careLevel"])
                    }
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-sm text-slate-900 focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 focus:outline-none"
                  >
                    <option value="Grau I">Grau I</option>
                    <option value="Grau II">Grau II</option>
                    <option value="Grau III">Grau III</option>
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor="res-allergies"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Alergias conhecidas
                </label>
                <input
                  id="res-allergies"
                  type="text"
                  value={allergies}
                  onChange={(event) => setAllergies(event.target.value)}
                  placeholder="Ex.: Dipirona, Penicilina (ou deixe em branco)"
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="res-condition"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Condição clínica / observações base
                </label>
                <textarea
                  id="res-condition"
                  rows={3}
                  value={baseCondition}
                  onChange={(event) => setBaseCondition(event.target.value)}
                  placeholder="Ex.: Hipertensão controlada, necessidade de auxílio no banho, dieta pastosa..."
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                className="inline-flex w-full items-center justify-center rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-teal-800"
              >
                Cadastrar residente
              </button>
            </form>
          </section>
        </div>
      </main>
    </div>
  );
}
