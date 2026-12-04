"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import {
  createInitialDemoState,
  getDefaultStaffByRole,
  getDeterministicResidentAvatar,
} from "@/lib/demo-data";
import {
  SHIFT_LABELS,
  type AuditEntry,
  type DailyRecord,
  type NewResidentInput,
  type ProntuarioState,
  type Resident,
  type StaffMember,
  type StaffRole,
  type UpsertDailyRecordInput,
} from "@/types/prontuario";

const STORAGE_KEY = "prontuario-diario-mvp:demo-state:v1";

type Listener = () => void;

const listeners = new Set<Listener>();

let cachedServerSnapshot: ProntuarioState | null = null;
let cachedClientSnapshot: ProntuarioState | null = null;
let cachedStorageAvailability: boolean | null = null;

function generateId(prefix: string): string {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function checkStorageAvailability(): boolean {
  if (typeof window === "undefined") {
    return false;
  }
  if (cachedStorageAvailability !== null) {
    return cachedStorageAvailability;
  }
  try {
    const probeKey = `${STORAGE_KEY}:probe`;
    window.localStorage.setItem(probeKey, "1");
    window.localStorage.removeItem(probeKey);
    cachedStorageAvailability = true;
    return true;
  } catch {
    cachedStorageAvailability = false;
    return false;
  }
}

function isValidStaffMember(value: unknown): value is StaffMember {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.id === "string" &&
    typeof candidate.name === "string" &&
    (candidate.role === "enfermeiro" ||
      candidate.role === "cuidador" ||
      candidate.role === "gestor")
  );
}

function isValidStoredState(value: unknown): value is ProntuarioState {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Record<string, unknown>;
  return (
    isValidStaffMember(candidate.currentStaff) &&
    Array.isArray(candidate.staffDirectory) &&
    Array.isArray(candidate.residents) &&
    Array.isArray(candidate.dailyRecords)
  );
}

function safeReadState(): ProntuarioState | null {
  if (!checkStorageAvailability()) {
    return null;
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return isValidStoredState(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function safeWriteState(state: ProntuarioState): void {
  if (!checkStorageAvailability()) {
    return;
  }
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Fallback silencioso em memória caso o storage esteja indisponível ou cheio
  }
}

function safeClearState(): void {
  if (!checkStorageAvailability()) {
    return;
  }
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Fallback silencioso
  }
}

function getServerSnapshot(): ProntuarioState {
  if (!cachedServerSnapshot) {
    cachedServerSnapshot = createInitialDemoState();
  }
  return cachedServerSnapshot;
}

function getClientSnapshot(): ProntuarioState {
  if (!cachedClientSnapshot) {
    cachedClientSnapshot = safeReadState() ?? createInitialDemoState();
  }
  return cachedClientSnapshot;
}

function emitChange(): void {
  for (const listener of listeners) {
    listener();
  }
}

function setStoreState(
  updater: (prev: ProntuarioState) => ProntuarioState,
): ProntuarioState {
  const previous = getClientSnapshot();
  const next = updater(previous);
  cachedClientSnapshot = next;
  safeWriteState(next);
  emitChange();
  return next;
}

function subscribe(listener: Listener): () => void {
  listeners.add(listener);

  const handleStorageEvent = (event: StorageEvent) => {
    if (event.key !== STORAGE_KEY) return;
    cachedClientSnapshot = safeReadState() ?? createInitialDemoState();
    emitChange();
  };

  if (typeof window !== "undefined") {
    window.addEventListener("storage", handleStorageEvent);
  }

  return () => {
    listeners.delete(listener);
    if (typeof window !== "undefined") {
      window.removeEventListener("storage", handleStorageEvent);
    }
  };
}

function sortDailyRecords(records: DailyRecord[]): DailyRecord[] {
  return [...records].sort((a, b) => {
    const dateCompare = b.referenceDate.localeCompare(a.referenceDate);
    if (dateCompare !== 0) return dateCompare;
    return b.updatedAt.localeCompare(a.updatedAt);
  });
}

export interface ProntuarioContextValue {
  state: ProntuarioState;
  currentStaff: StaffMember;
  staffDirectory: StaffMember[];
  residents: Resident[];
  dailyRecords: DailyRecord[];
  lastResetAt: string | null;
  storageAvailable: boolean;
  setCurrentStaff: (staff: StaffMember) => void;
  switchStaffProfile: (role: StaffRole, customName?: string) => StaffMember;
  addResident: (input: NewResidentInput) => Resident;
  upsertDailyRecord: (input: UpsertDailyRecordInput) => DailyRecord;
  resetDemoData: () => void;
}

const ProntuarioContext = createContext<ProntuarioContextValue | null>(null);

export function ProntuarioProvider({ children }: { children: ReactNode }) {
  const state = useSyncExternalStore(
    subscribe,
    getClientSnapshot,
    getServerSnapshot,
  );

  const storageAvailable = useSyncExternalStore(
    () => () => {},
    checkStorageAvailability,
    () => false,
  );

  const setCurrentStaff = useCallback((staff: StaffMember) => {
    setStoreState((prev) => ({
      ...prev,
      currentStaff: staff,
    }));
  }, []);

  const switchStaffProfile = useCallback(
    (role: StaffRole, customName?: string): StaffMember => {
      const baseStaff = getDefaultStaffByRole(role);
      const trimmedName = customName?.trim();
      const nextStaff: StaffMember = {
        ...baseStaff,
        name: trimmedName && trimmedName.length > 0 ? trimmedName : baseStaff.name,
      };
      setStoreState((prev) => ({
        ...prev,
        currentStaff: nextStaff,
      }));
      return nextStaff;
    },
    [],
  );

  const addResident = useCallback((input: NewResidentInput): Resident => {
    const nowIso = new Date().toISOString();
    const trimmedName = input.fullName.trim();
    const createdResident: Resident = {
      id: generateId("res"),
      fullName: trimmedName,
      preferredName: input.preferredName?.trim() || undefined,
      age: input.age,
      room: input.room.trim(),
      careLevel: input.careLevel,
      baseCondition: input.baseCondition.trim(),
      allergies: input.allergies?.trim() || undefined,
      avatarUrl:
        input.avatarUrl?.trim() || getDeterministicResidentAvatar(trimmedName),
      active: true,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    setStoreState((prev) => ({
      ...prev,
      residents: [createdResident, ...prev.residents],
    }));

    return createdResident;
  }, []);

  const upsertDailyRecord = useCallback(
    (input: UpsertDailyRecordInput): DailyRecord => {
      const nowIso = new Date().toISOString();
      let savedRecord: DailyRecord | null = null;

      setStoreState((prev) => {
        const actor = prev.currentStaff;
        const existingIndex = prev.dailyRecords.findIndex(
          (record) =>
            (input.id && record.id === input.id) ||
            (record.residentId === input.residentId &&
              record.referenceDate === input.referenceDate &&
              record.shift === input.shift),
        );

        const shiftLabel = SHIFT_LABELS[input.shift];

        if (existingIndex >= 0) {
          const existing = prev.dailyRecords[existingIndex];
          const auditEntry: AuditEntry = {
            id: generateId("aud"),
            authorId: actor.id,
            authorName: actor.name,
            authorRole: actor.role,
            timestamp: nowIso,
            action: "atualizacao_prontuario",
            summary: input.hasIncident
              ? `Prontuário do turno ${shiftLabel} atualizado com registro de intercorrência.`
              : `Prontuário do turno ${shiftLabel} atualizado (${input.diaperChangesCount} troca(s) de fralda).`,
          };

          const updated: DailyRecord = {
            ...existing,
            referenceDate: input.referenceDate,
            shift: input.shift,
            routine: input.routine,
            diaperChangesCount: Math.max(0, input.diaperChangesCount),
            diaperNotes: input.diaperNotes?.trim() || undefined,
            hasIncident: input.hasIncident,
            incidentSeverity: input.hasIncident
              ? (input.incidentSeverity ?? "leve")
              : undefined,
            incidentDescription: input.hasIncident
              ? input.incidentDescription?.trim() || undefined
              : undefined,
            generalNotes: input.generalNotes?.trim() || undefined,
            updatedById: actor.id,
            updatedByName: actor.name,
            updatedByRole: actor.role,
            updatedAt: nowIso,
            auditTrail: [...existing.auditTrail, auditEntry],
          };

          savedRecord = updated;
          const nextRecords = [...prev.dailyRecords];
          nextRecords[existingIndex] = updated;

          return {
            ...prev,
            dailyRecords: sortDailyRecords(nextRecords),
          };
        }

        const initialAudit: AuditEntry = {
          id: generateId("aud"),
          authorId: actor.id,
          authorName: actor.name,
          authorRole: actor.role,
          timestamp: nowIso,
          action: "criacao_prontuario",
          summary: input.hasIncident
            ? `Prontuário do turno ${shiftLabel} criado com intercorrência sinalizada.`
            : `Prontuário do turno ${shiftLabel} criado (${input.diaperChangesCount} troca(s) de fralda).`,
        };

        const created: DailyRecord = {
          id: input.id ?? generateId("rec"),
          residentId: input.residentId,
          referenceDate: input.referenceDate,
          shift: input.shift,
          routine: input.routine,
          diaperChangesCount: Math.max(0, input.diaperChangesCount),
          diaperNotes: input.diaperNotes?.trim() || undefined,
          hasIncident: input.hasIncident,
          incidentSeverity: input.hasIncident
            ? (input.incidentSeverity ?? "leve")
            : undefined,
          incidentDescription: input.hasIncident
            ? input.incidentDescription?.trim() || undefined
            : undefined,
          generalNotes: input.generalNotes?.trim() || undefined,
          createdById: actor.id,
          createdByName: actor.name,
          createdByRole: actor.role,
          createdAt: nowIso,
          updatedById: actor.id,
          updatedByName: actor.name,
          updatedByRole: actor.role,
          updatedAt: nowIso,
          auditTrail: [initialAudit],
        };

        savedRecord = created;

        return {
          ...prev,
          dailyRecords: sortDailyRecords([created, ...prev.dailyRecords]),
        };
      });

      if (!savedRecord) {
        throw new Error("Não foi possível salvar o prontuário diário.");
      }

      return savedRecord;
    },
    [],
  );

  const resetDemoData = useCallback(() => {
    safeClearState();
    const freshState: ProntuarioState = {
      ...createInitialDemoState(),
      lastResetAt: new Date().toISOString(),
    };
    cachedClientSnapshot = freshState;
    safeWriteState(freshState);
    emitChange();
  }, []);

  const value = useMemo<ProntuarioContextValue>(
    () => ({
      state,
      currentStaff: state.currentStaff,
      staffDirectory: state.staffDirectory,
      residents: state.residents,
      dailyRecords: state.dailyRecords,
      lastResetAt: state.lastResetAt,
      storageAvailable,
      setCurrentStaff,
      switchStaffProfile,
      addResident,
      upsertDailyRecord,
      resetDemoData,
    }),
    [
      state,
      storageAvailable,
      setCurrentStaff,
      switchStaffProfile,
      addResident,
      upsertDailyRecord,
      resetDemoData,
    ],
  );

  return (
    <ProntuarioContext.Provider value={value}>
      {children}
    </ProntuarioContext.Provider>
  );
}

export function useProntuario(): ProntuarioContextValue {
  const context = useContext(ProntuarioContext);
  if (!context) {
    throw new Error(
      "useProntuario deve ser utilizado dentro de um ProntuarioProvider.",
    );
  }
  return context;
}
