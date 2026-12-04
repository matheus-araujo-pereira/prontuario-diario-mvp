import {
  SHIFT_LABELS,
  STAFF_ROLE_LABELS,
  type DailyRecord,
  type IncidentSeverity,
  type Resident,
  type RoutineChecklist,
  type ShiftType,
  type StaffMember,
} from "@/types/prontuario";

export interface MonthlySummaryMetrics {
  totalRecords: number;
  totalDiapers: number;
  totalHydrationMl: number;
  averageHydrationMl: number | null;
  hydrationEntriesCount: number;
  totalIncidents: number;
}

const SHIFT_ORDER: Record<ShiftType, number> = {
  manha: 1,
  tarde: 2,
  noite: 3,
};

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

const SEVERITY_LABELS: Record<IncidentSeverity, string> = {
  leve: "Leve",
  moderada: "Moderada",
  alta: "Alta",
};

export function getCurrentYearMonth(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  return `${year}-${month}`;
}

export function formatDateBr(dateYmd: string): string {
  const parts = dateYmd.split("-");
  if (parts.length !== 3) return dateYmd;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export function formatDateTimeBr(iso: string): string {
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

export function formatMonthLabel(yearMonth: string): string {
  const [yearStr, monthStr] = yearMonth.split("-");
  const year = Number(yearStr);
  const month = Number(monthStr);
  if (!year || !month || month < 1 || month > 12) {
    return yearMonth;
  }
  const date = new Date(year, month - 1, 1);
  const formatted = new Intl.DateTimeFormat("pt-BR", {
    month: "long",
    year: "numeric",
  }).format(date);
  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
}

export function buildMonthlySummary(
  records: DailyRecord[],
): MonthlySummaryMetrics {
  let totalDiapers = 0;
  let totalHydrationMl = 0;
  let hydrationEntriesCount = 0;
  let totalIncidents = 0;

  for (const record of records) {
    totalDiapers += record.diaperChangesCount;
    if (
      typeof record.routine.hydrationMl === "number" &&
      !Number.isNaN(record.routine.hydrationMl)
    ) {
      totalHydrationMl += record.routine.hydrationMl;
      hydrationEntriesCount += 1;
    }
    if (record.hasIncident) {
      totalIncidents += 1;
    }
  }

  return {
    totalRecords: records.length,
    totalDiapers,
    totalHydrationMl,
    averageHydrationMl:
      hydrationEntriesCount > 0
        ? Math.round(totalHydrationMl / hydrationEntriesCount)
        : null,
    hydrationEntriesCount,
    totalIncidents,
  };
}

export function sortRecordsChronologically(
  records: DailyRecord[],
  order: "asc" | "desc" = "desc",
): DailyRecord[] {
  return [...records].sort((a, b) => {
    const dateDiff =
      order === "asc"
        ? a.referenceDate.localeCompare(b.referenceDate)
        : b.referenceDate.localeCompare(a.referenceDate);
    if (dateDiff !== 0) return dateDiff;

    const shiftDiff =
      order === "asc"
        ? SHIFT_ORDER[a.shift] - SHIFT_ORDER[b.shift]
        : SHIFT_ORDER[b.shift] - SHIFT_ORDER[a.shift];
    if (shiftDiff !== 0) return shiftDiff;

    return order === "asc"
      ? a.createdAt.localeCompare(b.createdAt)
      : b.updatedAt.localeCompare(a.updatedAt);
  });
}

export function slugifyForFilename(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
}

export interface ExportMonthlyPdfOptions {
  resident: Resident;
  referenceMonth: string; // YYYY-MM
  records: DailyRecord[];
  summary: MonthlySummaryMetrics;
  onlyIncidents: boolean;
  generatedBy: StaffMember;
}

export async function exportMonthlyPdfReport({
  resident,
  referenceMonth,
  records,
  summary,
  onlyIncidents,
  generatedBy,
}: ExportMonthlyPdfOptions): Promise<string> {
  const { jsPDF } = await import("jspdf");

  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 14;
  const contentWidth = pageWidth - marginX * 2;
  const bottomLimit = pageHeight - 18;
  const monthLabel = formatMonthLabel(referenceMonth);
  const generatedAtLabel = formatDateTimeBr(new Date().toISOString());

  let cursorY = 14;

  function drawContinuationHeader() {
    doc.setFillColor(15, 118, 110);
    doc.rect(marginX, 10, contentWidth, 8, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.5);
    doc.text(
      `PRONTUÁRIO DIÁRIO - CONTINUAÇÃO  |  ${resident.fullName}  |  ${monthLabel}`,
      marginX + 3,
      15.2,
    );
    doc.setTextColor(15, 23, 42);
    cursorY = 23;
  }

  function ensureSpace(requiredHeightMm: number) {
    if (cursorY + requiredHeightMm > bottomLimit) {
      doc.addPage();
      drawContinuationHeader();
    }
  }

  // 1. Cabeçalho institucional
  doc.setFillColor(15, 118, 110); // teal-700
  doc.roundedRect(marginX, cursorY, contentWidth, 24, 2.5, 2.5, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.text("PRONTUÁRIO DIÁRIO - RELATÓRIO MENSAL", marginX + 4, cursorY + 8.5);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.text(
    "Instituição de Longa Permanência para Idosos (ILPI)  |  Documento para Conferência Interna e Fiscalização",
    marginX + 4,
    cursorY + 14,
  );
  doc.text(
    `Período: ${monthLabel}   |   Emitido em: ${generatedAtLabel}   |   Modo: demo_vitrine`,
    marginX + 4,
    cursorY + 19.5,
  );

  cursorY += 29;
  doc.setTextColor(15, 23, 42);

  // 2. Bloco de identificação do residente
  const conditionLines = doc.splitTextToSize(
    `Condição / observações base: ${resident.baseCondition}`,
    contentWidth - 8,
  ) as string[];
  const residentBoxHeight = 20 + conditionLines.length * 4.2;

  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.roundedRect(marginX, cursorY, contentWidth, residentBoxHeight, 2, 2, "FD");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(10.5);
  doc.text(
    resident.preferredName
      ? `${resident.fullName} (${resident.preferredName})`
      : resident.fullName,
    marginX + 4,
    cursorY + 6.5,
  );

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(51, 65, 85);
  doc.text(
    `Quarto/Ala: ${resident.room}   |   Idade: ${resident.age} anos   |   Nível de cuidado: ${resident.careLevel}`,
    marginX + 4,
    cursorY + 11.8,
  );
  doc.text(
    `Alergias: ${resident.allergies || "Sem alergias registradas"}   |   Emitido por: ${generatedBy.name} (${STAFF_ROLE_LABELS[generatedBy.role]})`,
    marginX + 4,
    cursorY + 16.5,
  );
  doc.text(conditionLines, marginX + 4, cursorY + 21.5);

  cursorY += residentBoxHeight + 5;

  if (onlyIncidents) {
    doc.setFillColor(254, 243, 199);
    doc.setDrawColor(245, 158, 11);
    doc.roundedRect(marginX, cursorY, contentWidth, 7.5, 1.5, 1.5, "FD");
    doc.setTextColor(146, 64, 14);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    doc.text(
      "FILTRO APLICADO: Exibindo exclusivamente registros com intercorrência sinalizada neste mês.",
      marginX + 3,
      cursorY + 5,
    );
    cursorY += 11;
  }

  // 3. Resumo de métricas do mês
  const metricGap = 3;
  const metricWidth = (contentWidth - metricGap * 3) / 4;
  const metrics = [
    {
      label: "Evoluções no mês",
      value: String(summary.totalRecords),
      sub: "registros lançados",
    },
    {
      label: "Fraldas utilizadas",
      value: String(summary.totalDiapers),
      sub: "trocas acumuladas",
    },
    {
      label: "Hidratação total",
      value:
        summary.hydrationEntriesCount > 0
          ? `${summary.totalHydrationMl} mL`
          : "N/I",
      sub:
        summary.averageHydrationMl !== null
          ? `média ${summary.averageHydrationMl} mL/reg.`
          : "sem volume informado",
    },
    {
      label: "Intercorrências",
      value: String(summary.totalIncidents),
      sub: summary.totalIncidents > 0 ? "requer atenção" : "sem ocorrências",
    },
  ];

  metrics.forEach((metric, index) => {
    const x = marginX + index * (metricWidth + metricGap);
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(203, 213, 225);
    doc.roundedRect(x, cursorY, metricWidth, 18, 2, 2, "FD");

    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text(metric.label, x + 3, cursorY + 5);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.setTextColor(15, 23, 42);
    doc.text(metric.value, x + 3, cursorY + 11.5);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(7);
    doc.setTextColor(100, 116, 139);
    doc.text(metric.sub, x + 3, cursorY + 15.8);
  });

  cursorY += 23;

  // 4. Lançamentos cronológicos do mês
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);
  doc.text("REGISTROS CRONOLÓGICOS DO PERÍODO", marginX, cursorY);
  cursorY += 4.5;

  const orderedRecords = sortRecordsChronologically(records, "asc");

  if (orderedRecords.length === 0) {
    ensureSpace(16);
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(203, 213, 225);
    doc.roundedRect(marginX, cursorY, contentWidth, 12, 2, 2, "FD");
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(71, 85, 105);
    doc.text(
      "Nenhum lançamento de prontuário encontrado para os critérios selecionados neste mês.",
      marginX + 4,
      cursorY + 7.5,
    );
    cursorY += 17;
  } else {
    for (const record of orderedRecords) {
      const checklistParts = [
        `Banho: ${record.routine.bathCompleted ? "Sim" : "Não"}`,
        `Hig. oral: ${record.routine.oralHygieneCompleted ? "Sim" : "Não"}`,
        `Medicação: ${record.routine.medicationAdministered ? "Sim" : "Não"}`,
        `Mobilidade: ${record.routine.mobilityAssisted ? "Assistida" : "Autônoma"}`,
        `Alimentação: ${MEAL_LABELS[record.routine.mealsAccepted]}`,
        `Hidratação: ${record.routine.hydrationAdequate ? "Adequada" : "Baixa"}${
          record.routine.hydrationMl !== undefined
            ? ` (${record.routine.hydrationMl} mL)`
            : ""
        }`,
        `Sono: ${SLEEP_LABELS[record.routine.sleepQuality]}`,
        `Humor: ${MOOD_LABELS[record.routine.moodState]}`,
      ];

      const routineLines = doc.splitTextToSize(
        `Rotina: ${checklistParts.join("  |  ")}`,
        contentWidth - 8,
      ) as string[];

      const diaperText = record.diaperNotes
        ? `Fraldas: ${record.diaperChangesCount} troca(s) - ${record.diaperNotes}`
        : `Fraldas: ${record.diaperChangesCount} troca(s)`;
      const diaperLines = doc.splitTextToSize(
        diaperText,
        contentWidth - 8,
      ) as string[];

      const incidentLines = record.hasIncident
        ? (doc.splitTextToSize(
            `INTERCORRÊNCIA (${SEVERITY_LABELS[record.incidentSeverity ?? "leve"]}): ${
              record.incidentDescription || "Sinalizada sem descrição detalhada."
            }`,
            contentWidth - 8,
          ) as string[])
        : [];

      const notesLines = record.generalNotes
        ? (doc.splitTextToSize(
            `Observações gerais: ${record.generalNotes}`,
            contentWidth - 8,
          ) as string[])
        : [];

      const auditLines = doc.splitTextToSize(
        `Auditoria: Criado por ${record.createdByName} (${STAFF_ROLE_LABELS[record.createdByRole]}) em ${formatDateTimeBr(
          record.createdAt,
        )}  |  Última atualização: ${record.updatedByName} (${STAFF_ROLE_LABELS[record.updatedByRole]}) em ${formatDateTimeBr(
          record.updatedAt,
        )} (${record.auditTrail.length} evento(s))`,
        contentWidth - 8,
      ) as string[];

      const lineHeight = 3.9;
      const headerHeight = 7;
      const bodyPadding = 6;
      const cardHeight =
        headerHeight +
        bodyPadding +
        (routineLines.length +
          diaperLines.length +
          incidentLines.length +
          notesLines.length +
          auditLines.length) *
          lineHeight +
        (incidentLines.length > 0 ? 1.5 : 0) +
        (notesLines.length > 0 ? 1 : 0) +
        2.5;

      ensureSpace(cardHeight + 3);

      // Moldura do cartão do registro
      doc.setDrawColor(
        record.hasIncident ? 245 : 203,
        record.hasIncident ? 158 : 213,
        record.hasIncident ? 11 : 225,
      );
      doc.setFillColor(255, 255, 255);
      doc.roundedRect(marginX, cursorY, contentWidth, cardHeight, 2, 2, "FD");

      // Faixa superior do cartão
      if (record.hasIncident) {
        doc.setFillColor(254, 243, 199);
      } else {
        doc.setFillColor(241, 245, 249);
      }
      doc.rect(marginX + 0.2, cursorY + 0.2, contentWidth - 0.4, headerHeight, "F");

      doc.setFont("helvetica", "bold");
      doc.setFontSize(8.5);
      doc.setTextColor(15, 23, 42);
      doc.text(
        `${formatDateBr(record.referenceDate)}  -  Turno: ${SHIFT_LABELS[record.shift]}`,
        marginX + 4,
        cursorY + 4.9,
      );

      if (record.hasIncident) {
        doc.setTextColor(180, 83, 9);
        doc.text(
          `ALERTA: INTERCORRÊNCIA ${SEVERITY_LABELS[record.incidentSeverity ?? "leve"].toUpperCase()}`,
          marginX + contentWidth - 4,
          cursorY + 4.9,
          { align: "right" },
        );
      } else {
        doc.setFont("helvetica", "normal");
        doc.setFontSize(8);
        doc.setTextColor(71, 85, 105);
        doc.text(
          `Fraldas: ${record.diaperChangesCount}`,
          marginX + contentWidth - 4,
          cursorY + 4.9,
          { align: "right" },
        );
      }

      let innerY = cursorY + headerHeight + 4.2;

      doc.setFont("helvetica", "normal");
      doc.setFontSize(8);
      doc.setTextColor(30, 41, 59);
      doc.text(routineLines, marginX + 4, innerY);
      innerY += routineLines.length * lineHeight + 0.8;

      doc.text(diaperLines, marginX + 4, innerY);
      innerY += diaperLines.length * lineHeight + 0.8;

      if (incidentLines.length > 0) {
        doc.setFont("helvetica", "bold");
        doc.setTextColor(154, 52, 18);
        doc.text(incidentLines, marginX + 4, innerY);
        innerY += incidentLines.length * lineHeight + 1.2;
      }

      if (notesLines.length > 0) {
        doc.setFont("helvetica", "normal");
        doc.setTextColor(51, 65, 85);
        doc.text(notesLines, marginX + 4, innerY);
        innerY += notesLines.length * lineHeight + 0.8;
      }

      doc.setFont("helvetica", "italic");
      doc.setFontSize(7.4);
      doc.setTextColor(100, 116, 139);
      doc.text(auditLines, marginX + 4, innerY + 0.5);

      cursorY += cardHeight + 3.5;
    }
  }

  // 5. Bloco de conferência e assinatura (sempre intacto em uma mesma página)
  ensureSpace(36);
  cursorY += 2;
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(148, 163, 184);
  doc.roundedRect(marginX, cursorY, contentWidth, 32, 2, 2, "FD");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(15, 23, 42);
  doc.text(
    "BLOCO DE CONFERÊNCIA INTERNA E FISCALIZAÇÃO",
    marginX + 4,
    cursorY + 6,
  );

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(71, 85, 105);
  doc.text(
    "Declaro que os registros acima conferem com o prontuário diário eletrônico da instituição para o período informado.",
    marginX + 4,
    cursorY + 11,
  );

  const sigY = cursorY + 23;
  const sigWidth = (contentWidth - 18) / 3;

  doc.setDrawColor(100, 116, 139);
  doc.line(marginX + 4, sigY, marginX + 4 + sigWidth, sigY);
  doc.line(
    marginX + 9 + sigWidth,
    sigY,
    marginX + 9 + sigWidth * 2,
    sigY,
  );
  doc.line(
    marginX + 14 + sigWidth * 2,
    sigY,
    marginX + contentWidth - 4,
    sigY,
  );

  doc.setFontSize(7.2);
  doc.text("Responsável Técnico / Enfermagem", marginX + 4, sigY + 4);
  doc.text("Coordenação / Gestão ILPI", marginX + 9 + sigWidth, sigY + 4);
  doc.text(
    "Data de Conferência / Carimbo",
    marginX + 14 + sigWidth * 2,
    sigY + 4,
  );

  // 6. Rodapé com numeração de páginas em todas as folhas
  const totalPages = doc.getNumberOfPages();
  for (let page = 1; page <= totalPages; page += 1) {
    doc.setPage(page);
    doc.setDrawColor(226, 232, 240);
    doc.line(marginX, pageHeight - 13, pageWidth - marginX, pageHeight - 13);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text(
      `prontuario-diario-mvp  |  ${resident.fullName}  |  ${monthLabel}`,
      marginX,
      pageHeight - 8.5,
    );
    doc.text(
      `Página ${page} de ${totalPages}`,
      pageWidth - marginX,
      pageHeight - 8.5,
      { align: "right" },
    );
  }

  const slug = slugifyForFilename(resident.fullName) || "residente";
  const fileName = `prontuario-${slug}-${referenceMonth}.pdf`;
  doc.save(fileName);

  return fileName;
}
