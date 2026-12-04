import type {
  DailyRecord,
  ProntuarioState,
  Resident,
  StaffMember,
  StaffRole,
} from "@/types/prontuario";

export const LOCAL_AVATAR_POOL = [
  "/avatars/resident-maria.svg",
  "/avatars/resident-antonio.svg",
  "/avatars/resident-nair.svg",
  "/avatars/resident-jose.svg",
  "/avatars/resident-terezinha.svg",
  "/avatars/resident-default.svg",
] as const;

export function getDeterministicResidentAvatar(seed: string | number): string {
  const pool = LOCAL_AVATAR_POOL.slice(0, 5);
  if (typeof seed === "number") {
    return pool[Math.abs(seed) % pool.length];
  }
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return pool[hash % pool.length];
}

export const DEMO_STAFF_DIRECTORY: StaffMember[] = [
  {
    id: "staff-enf-01",
    name: "Camila Duarte",
    role: "enfermeiro",
    registry: "COREN-MG 482.910",
    department: "Enfermagem Responsável",
  },
  {
    id: "staff-cuid-01",
    name: "Marcos Vinícius",
    role: "cuidador",
    registry: "Equipe Assistencial — Ala A",
    department: "Cuidado Diário",
  },
  {
    id: "staff-gest-01",
    name: "Patrícia Nogueira",
    role: "gestor",
    registry: "Coordenação ILPI",
    department: "Gestão & Auditoria",
  },
];

export const DEFAULT_DEMO_STAFF: StaffMember = DEMO_STAFF_DIRECTORY[0];

export function getDefaultStaffByRole(role: StaffRole): StaffMember {
  return (
    DEMO_STAFF_DIRECTORY.find((member) => member.role === role) ??
    DEFAULT_DEMO_STAFF
  );
}

function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

function formatDateInCurrentMonth(daysAgo: number, referenceNow: Date): string {
  const year = referenceNow.getFullYear();
  const month = referenceNow.getMonth() + 1;
  const clampedDay = Math.max(1, referenceNow.getDate() - daysAgo);
  return `${year}-${pad2(month)}-${pad2(clampedDay)}`;
}

function buildIsoTimestamp(dateYmd: string, timeHhMm: string): string {
  return `${dateYmd}T${timeHhMm}:00.000Z`;
}

export function createDemoResidents(referenceNow = new Date()): Resident[] {
  const createdDate = formatDateInCurrentMonth(
    Math.min(referenceNow.getDate() - 1, 10),
    referenceNow,
  );
  const createdIso = buildIsoTimestamp(createdDate, "09:00");

  return [
    {
      id: "res-maria-helena",
      fullName: "Maria Helena Vasconcelos",
      preferredName: "Dona Maria Helena",
      age: 84,
      room: "Quarto 102 • Leito A",
      careLevel: "Grau II",
      baseCondition:
        "Hipertensão controlada e artrose em joelhos; deambulação assistida com andador.",
      allergies: "Dipirona",
      avatarUrl: "/avatars/resident-maria.svg",
      active: true,
      createdAt: createdIso,
      updatedAt: createdIso,
    },
    {
      id: "res-antonio-carlos",
      fullName: "Antônio Carlos Figueiredo",
      preferredName: "Seu Antônio",
      age: 88,
      room: "Quarto 104 • Leito B",
      careLevel: "Grau III",
      baseCondition:
        "Demência em estágio moderado e uso contínuo de fralda geriátrica; dieta pastosa assistida.",
      allergies: "Sem alergias registradas",
      avatarUrl: "/avatars/resident-antonio.svg",
      active: true,
      createdAt: createdIso,
      updatedAt: createdIso,
    },
    {
      id: "res-nair-oliveira",
      fullName: "Nair Aparecida de Oliveira",
      preferredName: "Dona Nair",
      age: 79,
      room: "Quarto 105 • Leito A",
      careLevel: "Grau I",
      baseCondition:
        "Diabetes tipo 2 compensada; independente para alimentação e atividades recreativas.",
      allergies: "Sulfa",
      avatarUrl: "/avatars/resident-nair.svg",
      active: true,
      createdAt: createdIso,
      updatedAt: createdIso,
    },
    {
      id: "res-jose-roberto",
      fullName: "José Roberto Mendes",
      preferredName: "Seu José",
      age: 86,
      room: "Quarto 108 • Leito A",
      careLevel: "Grau III",
      baseCondition:
        "Sequela motora pós-AVC à direita; mudança de decúbito a cada 2h e monitoramento cutâneo.",
      allergies: "Sem alergias registradas",
      avatarUrl: "/avatars/resident-jose.svg",
      active: true,
      createdAt: createdIso,
      updatedAt: createdIso,
    },
    {
      id: "res-terezinha-souza",
      fullName: "Terezinha de Jesus Souza",
      preferredName: "Dona Terezinha",
      age: 82,
      room: "Quarto 110 • Leito B",
      careLevel: "Grau II",
      baseCondition:
        "Osteoporose e risco moderado de queda; necessita supervisão no banho e período noturno.",
      allergies: "Iodo",
      avatarUrl: "/avatars/resident-terezinha.svg",
      active: true,
      createdAt: createdIso,
      updatedAt: createdIso,
    },
  ];
}

export function createDemoDailyRecords(referenceNow = new Date()): DailyRecord[] {
  const enfermeiro = DEMO_STAFF_DIRECTORY[0];
  const cuidador = DEMO_STAFF_DIRECTORY[1];
  const gestor = DEMO_STAFF_DIRECTORY[2];

  const today = formatDateInCurrentMonth(0, referenceNow);
  const yesterday = formatDateInCurrentMonth(1, referenceNow);
  const twoDaysAgo = formatDateInCurrentMonth(2, referenceNow);
  const fourDaysAgo = formatDateInCurrentMonth(4, referenceNow);

  return [
    {
      id: "rec-seed-01",
      residentId: "res-maria-helena",
      referenceDate: today,
      shift: "manha",
      routine: {
        bathCompleted: true,
        oralHygieneCompleted: true,
        mealsAccepted: "total",
        hydrationAdequate: true,
        hydrationMl: 950,
        medicationAdministered: true,
        mobilityAssisted: true,
        sleepQuality: "tranquilo",
        moodState: "alegre",
      },
      diaperChangesCount: 1,
      diaperNotes: "Uso preventivo noturno retirado pela manhã sem alterações cutâneas.",
      hasIncident: false,
      generalNotes:
        "Participou da roda de música na sala comum e realizou caminhada assistida no jardim.",
      createdById: cuidador.id,
      createdByName: cuidador.name,
      createdByRole: cuidador.role,
      createdAt: buildIsoTimestamp(today, "11:20"),
      updatedById: enfermeiro.id,
      updatedByName: enfermeiro.name,
      updatedByRole: enfermeiro.role,
      updatedAt: buildIsoTimestamp(today, "11:45"),
      auditTrail: [
        {
          id: "aud-seed-01a",
          authorId: cuidador.id,
          authorName: cuidador.name,
          authorRole: cuidador.role,
          timestamp: buildIsoTimestamp(today, "11:20"),
          action: "criacao_prontuario",
          summary: "Registro inicial do turno da manhã lançado pela equipe assistencial.",
        },
        {
          id: "aud-seed-01b",
          authorId: enfermeiro.id,
          authorName: enfermeiro.name,
          authorRole: enfermeiro.role,
          timestamp: buildIsoTimestamp(today, "11:45"),
          action: "atualizacao_prontuario",
          summary: "Conferência de medicação matinal e validação da enfermagem.",
        },
      ],
    },
    {
      id: "rec-seed-02",
      residentId: "res-antonio-carlos",
      referenceDate: today,
      shift: "manha",
      routine: {
        bathCompleted: true,
        oralHygieneCompleted: true,
        mealsAccepted: "parcial",
        hydrationAdequate: true,
        hydrationMl: 780,
        medicationAdministered: true,
        mobilityAssisted: true,
        sleepQuality: "interrompido",
        moodState: "sonolento",
      },
      diaperChangesCount: 3,
      diaperNotes: "Trocas realizadas às 07h, 10h e 12h30 com creme barreira aplicado.",
      hasIncident: true,
      incidentSeverity: "leve",
      incidentDescription:
        "Aceitou cerca de 60% do almoço pastoso devido a sonolência; oferecido reforço hídrico fracionado e mantido em observação.",
      generalNotes: "Pele íntegra em região sacral; posicionado em poltrona reclinável.",
      createdById: enfermeiro.id,
      createdByName: enfermeiro.name,
      createdByRole: enfermeiro.role,
      createdAt: buildIsoTimestamp(today, "12:50"),
      updatedById: enfermeiro.id,
      updatedByName: enfermeiro.name,
      updatedByRole: enfermeiro.role,
      updatedAt: buildIsoTimestamp(today, "12:50"),
      auditTrail: [
        {
          id: "aud-seed-02a",
          authorId: enfermeiro.id,
          authorName: enfermeiro.name,
          authorRole: enfermeiro.role,
          timestamp: buildIsoTimestamp(today, "12:50"),
          action: "criacao_prontuario",
          summary: "Evolução diária com alerta leve de aceitação alimentar parcial.",
        },
      ],
    },
    {
      id: "rec-seed-03",
      residentId: "res-jose-roberto",
      referenceDate: today,
      shift: "tarde",
      routine: {
        bathCompleted: true,
        oralHygieneCompleted: true,
        mealsAccepted: "total",
        hydrationAdequate: true,
        hydrationMl: 1100,
        medicationAdministered: true,
        mobilityAssisted: true,
        sleepQuality: "tranquilo",
        moodState: "estavel",
      },
      diaperChangesCount: 4,
      diaperNotes: "Diurese preservada; 4 trocas regulares com pele íntegra.",
      hasIncident: false,
      generalNotes:
        "Mudança de decúbito mantida rigorosamente a cada 2 horas e sessão de fisioterapia respiratória concluída.",
      createdById: cuidador.id,
      createdByName: cuidador.name,
      createdByRole: cuidador.role,
      createdAt: buildIsoTimestamp(today, "16:40"),
      updatedById: cuidador.id,
      updatedByName: cuidador.name,
      updatedByRole: cuidador.role,
      updatedAt: buildIsoTimestamp(today, "16:40"),
      auditTrail: [
        {
          id: "aud-seed-03a",
          authorId: cuidador.id,
          authorName: cuidador.name,
          authorRole: cuidador.role,
          timestamp: buildIsoTimestamp(today, "16:40"),
          action: "criacao_prontuario",
          summary: "Registro do turno da tarde com checklist completo e 4 trocas de fralda.",
        },
      ],
    },
    {
      id: "rec-seed-04",
      residentId: "res-terezinha-souza",
      referenceDate: yesterday,
      shift: "noite",
      routine: {
        bathCompleted: false,
        oralHygieneCompleted: true,
        mealsAccepted: "total",
        hydrationAdequate: true,
        hydrationMl: 650,
        medicationAdministered: true,
        mobilityAssisted: true,
        sleepQuality: "agitado",
        moodState: "ansioso",
      },
      diaperChangesCount: 2,
      diaperNotes: "Duas trocas noturnas com assistência para ida ao sanitário às 02h.",
      hasIncident: true,
      incidentSeverity: "moderada",
      incidentDescription:
        "Episódio de agitação e tentativa de levantar sem chamar campainha às 01h40; acolhida imediatamente sem queda, PA 140/85 mmHg normalizada após 30 min.",
      generalNotes:
        "Grades de proteção conferidas e comunicada a enfermagem na passagem de plantão.",
      createdById: enfermeiro.id,
      createdByName: enfermeiro.name,
      createdByRole: enfermeiro.role,
      createdAt: buildIsoTimestamp(yesterday, "22:30"),
      updatedById: gestor.id,
      updatedByName: gestor.name,
      updatedByRole: gestor.role,
      updatedAt: buildIsoTimestamp(today, "08:15"),
      auditTrail: [
        {
          id: "aud-seed-04a",
          authorId: enfermeiro.id,
          authorName: enfermeiro.name,
          authorRole: enfermeiro.role,
          timestamp: buildIsoTimestamp(yesterday, "22:30"),
          action: "criacao_prontuario",
          summary: "Intercorrência noturna moderada registrada com conduta preventiva.",
        },
        {
          id: "aud-seed-04b",
          authorId: gestor.id,
          authorName: gestor.name,
          authorRole: gestor.role,
          timestamp: buildIsoTimestamp(today, "08:15"),
          action: "atualizacao_prontuario",
          summary: "Registro conferido pela coordenação para acompanhamento familiar.",
        },
      ],
    },
    {
      id: "rec-seed-05",
      residentId: "res-nair-oliveira",
      referenceDate: yesterday,
      shift: "manha",
      routine: {
        bathCompleted: true,
        oralHygieneCompleted: true,
        mealsAccepted: "total",
        hydrationAdequate: true,
        hydrationMl: 1350,
        medicationAdministered: true,
        mobilityAssisted: false,
        sleepQuality: "tranquilo",
        moodState: "alegre",
      },
      diaperChangesCount: 0,
      diaperNotes: "Continente, uso autônomo do banheiro sem intercorrências.",
      hasIncident: false,
      generalNotes:
        "Glicemia capilar em jejum 108 mg/dL; participou da oficina de pintura e leitura.",
      createdById: cuidador.id,
      createdByName: cuidador.name,
      createdByRole: cuidador.role,
      createdAt: buildIsoTimestamp(yesterday, "11:10"),
      updatedById: cuidador.id,
      updatedByName: cuidador.name,
      updatedByRole: cuidador.role,
      updatedAt: buildIsoTimestamp(yesterday, "11:10"),
      auditTrail: [
        {
          id: "aud-seed-05a",
          authorId: cuidador.id,
          authorName: cuidador.name,
          authorRole: cuidador.role,
          timestamp: buildIsoTimestamp(yesterday, "11:10"),
          action: "criacao_prontuario",
          summary: "Rotina matinal sem intercorrências registrada.",
        },
      ],
    },
    {
      id: "rec-seed-06",
      residentId: "res-antonio-carlos",
      referenceDate: yesterday,
      shift: "tarde",
      routine: {
        bathCompleted: false,
        oralHygieneCompleted: true,
        mealsAccepted: "total",
        hydrationAdequate: true,
        hydrationMl: 920,
        medicationAdministered: true,
        mobilityAssisted: true,
        sleepQuality: "tranquilo",
        moodState: "estavel",
      },
      diaperChangesCount: 5,
      diaperNotes: "Cinco trocas distribuídas ao longo do plantão vespertino.",
      hasIncident: false,
      generalNotes: "Recebeu visita da filha às 15h e permaneceu calmo e participativo.",
      createdById: cuidador.id,
      createdByName: cuidador.name,
      createdByRole: cuidador.role,
      createdAt: buildIsoTimestamp(yesterday, "17:30"),
      updatedById: cuidador.id,
      updatedByName: cuidador.name,
      updatedByRole: cuidador.role,
      updatedAt: buildIsoTimestamp(yesterday, "17:30"),
      auditTrail: [
        {
          id: "aud-seed-06a",
          authorId: cuidador.id,
          authorName: cuidador.name,
          authorRole: cuidador.role,
          timestamp: buildIsoTimestamp(yesterday, "17:30"),
          action: "criacao_prontuario",
          summary: "Plantão vespertino lançado com controle de fraldas e visita familiar.",
        },
      ],
    },
    {
      id: "rec-seed-07",
      residentId: "res-maria-helena",
      referenceDate: twoDaysAgo,
      shift: "tarde",
      routine: {
        bathCompleted: true,
        oralHygieneCompleted: true,
        mealsAccepted: "total",
        hydrationAdequate: false,
        hydrationMl: 540,
        medicationAdministered: true,
        mobilityAssisted: true,
        sleepQuality: "tranquilo",
        moodState: "estavel",
      },
      diaperChangesCount: 1,
      diaperNotes: "Uma troca preventiva após o descanso da tarde.",
      hasIncident: true,
      incidentSeverity: "leve",
      incidentDescription:
        "Baixa ingestão hídrica espontânea no período da tarde; iniciada oferta fracionada com suco natural e gelatina.",
      generalNotes: "Sem queixas álgicas em joelhos durante deambulação.",
      createdById: enfermeiro.id,
      createdByName: enfermeiro.name,
      createdByRole: enfermeiro.role,
      createdAt: buildIsoTimestamp(twoDaysAgo, "17:05"),
      updatedById: enfermeiro.id,
      updatedByName: enfermeiro.name,
      updatedByRole: enfermeiro.role,
      updatedAt: buildIsoTimestamp(twoDaysAgo, "17:05"),
      auditTrail: [
        {
          id: "aud-seed-07a",
          authorId: enfermeiro.id,
          authorName: enfermeiro.name,
          authorRole: enfermeiro.role,
          timestamp: buildIsoTimestamp(twoDaysAgo, "17:05"),
          action: "criacao_prontuario",
          summary: "Registro vespertino com alerta leve de hidratação.",
        },
      ],
    },
    {
      id: "rec-seed-08",
      residentId: "res-jose-roberto",
      referenceDate: fourDaysAgo,
      shift: "noite",
      routine: {
        bathCompleted: false,
        oralHygieneCompleted: true,
        mealsAccepted: "total",
        hydrationAdequate: true,
        hydrationMl: 850,
        medicationAdministered: true,
        mobilityAssisted: true,
        sleepQuality: "tranquilo",
        moodState: "estavel",
      },
      diaperChangesCount: 3,
      diaperNotes: "Três trocas noturnas sem sinais de hiperemia.",
      hasIncident: false,
      generalNotes: "Noite tranquila, sinais vitais dentro da faixa basal do residente.",
      createdById: enfermeiro.id,
      createdByName: enfermeiro.name,
      createdByRole: enfermeiro.role,
      createdAt: buildIsoTimestamp(fourDaysAgo, "21:50"),
      updatedById: enfermeiro.id,
      updatedByName: enfermeiro.name,
      updatedByRole: enfermeiro.role,
      updatedAt: buildIsoTimestamp(fourDaysAgo, "21:50"),
      auditTrail: [
        {
          id: "aud-seed-08a",
          authorId: enfermeiro.id,
          authorName: enfermeiro.name,
          authorRole: enfermeiro.role,
          timestamp: buildIsoTimestamp(fourDaysAgo, "21:50"),
          action: "criacao_prontuario",
          summary: "Evolução noturna lançada pela enfermagem de plantão.",
        },
      ],
    },
  ];
}

export function createInitialDemoState(
  referenceNow = new Date(),
): ProntuarioState {
  return {
    currentStaff: DEFAULT_DEMO_STAFF,
    staffDirectory: DEMO_STAFF_DIRECTORY,
    residents: createDemoResidents(referenceNow),
    dailyRecords: createDemoDailyRecords(referenceNow),
    lastResetAt: null,
  };
}
