export type StaffRole = "enfermeiro" | "cuidador" | "gestor";

export type ShiftType = "manha" | "tarde" | "noite";

export type AuditAction =
  | "criacao_prontuario"
  | "atualizacao_prontuario"
  | "cadastro_residente"
  | "troca_perfil"
  | "restauracao_demo";

export type IncidentSeverity = "leve" | "moderada" | "alta";

export interface StaffMember {
  id: string;
  name: string;
  role: StaffRole;
  registry?: string;
  department?: string;
}

export interface Resident {
  id: string;
  fullName: string;
  preferredName?: string;
  age: number;
  room: string;
  careLevel: "Grau I" | "Grau II" | "Grau III";
  baseCondition: string;
  allergies?: string;
  avatarUrl: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface RoutineChecklist {
  bathCompleted: boolean;
  oralHygieneCompleted: boolean;
  mealsAccepted: "total" | "parcial" | "recusou";
  hydrationAdequate: boolean;
  hydrationMl?: number;
  medicationAdministered: boolean;
  mobilityAssisted: boolean;
  sleepQuality: "tranquilo" | "agitado" | "interrompido";
  moodState: "estavel" | "sonolento" | "ansioso" | "alegre";
}

export interface AuditEntry {
  id: string;
  authorId: string;
  authorName: string;
  authorRole: StaffRole;
  timestamp: string;
  action: AuditAction;
  summary: string;
}

export interface DailyRecord {
  id: string;
  residentId: string;
  referenceDate: string; // YYYY-MM-DD
  shift: ShiftType;
  routine: RoutineChecklist;
  diaperChangesCount: number;
  diaperNotes?: string;
  hasIncident: boolean;
  incidentSeverity?: IncidentSeverity;
  incidentDescription?: string;
  generalNotes?: string;
  createdById: string;
  createdByName: string;
  createdByRole: StaffRole;
  createdAt: string; // ISO-8601
  updatedById: string;
  updatedByName: string;
  updatedByRole: StaffRole;
  updatedAt: string; // ISO-8601
  auditTrail: AuditEntry[];
}

export interface NewResidentInput {
  fullName: string;
  preferredName?: string;
  age: number;
  room: string;
  careLevel: Resident["careLevel"];
  baseCondition: string;
  allergies?: string;
  avatarUrl?: string;
}

export interface UpsertDailyRecordInput {
  id?: string;
  residentId: string;
  referenceDate: string;
  shift: ShiftType;
  routine: RoutineChecklist;
  diaperChangesCount: number;
  diaperNotes?: string;
  hasIncident: boolean;
  incidentSeverity?: IncidentSeverity;
  incidentDescription?: string;
  generalNotes?: string;
}

export interface ProntuarioState {
  currentStaff: StaffMember;
  staffDirectory: StaffMember[];
  residents: Resident[];
  dailyRecords: DailyRecord[];
  lastResetAt: string | null;
}

export const STAFF_ROLE_LABELS: Record<StaffRole, string> = {
  enfermeiro: "Enfermeiro(a)",
  cuidador: "Cuidador(a)",
  gestor: "Gestor(a)",
};

export const SHIFT_LABELS: Record<ShiftType, string> = {
  manha: "Manhã",
  tarde: "Tarde",
  noite: "Noite",
};
