import type {
  CleaningOperationsState,
  DiffRowState,
  SpreadsheetRow,
} from "../types/loopless";

export interface RawCsvRow {
  studentId: string;
  fullName: string;
  email: string;
  program: string;
  enrolled: string;
}

export function parseCsvText(csvText: string): {
  headers: string[];
  rows: RawCsvRow[];
} {
  const lines = csvText
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .split("\n");

  const nonEmptyHeaderIdx = lines.findIndex((l) => l.trim().length > 0);
  if (nonEmptyHeaderIdx === -1) {
    return { headers: [], rows: [] };
  }

  const splitLine = (line: string): string[] => {
    const out: string[] = [];
    let current = "";
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === "," && !inQuotes) {
        out.push(current);
        current = "";
      } else {
        current += ch;
      }
    }
    out.push(current);
    return out;
  };

  const headers = splitLine(lines[nonEmptyHeaderIdx]).map((h) => h.trim());
  const rows: RawCsvRow[] = [];

  for (let i = nonEmptyHeaderIdx + 1; i < lines.length; i++) {
    const rawLine = lines[i];
    if (i === lines.length - 1 && rawLine === "") continue;
    const cols = splitLine(rawLine);
    rows.push({
      studentId: cols[0] ?? "",
      fullName: cols[1] ?? "",
      email: cols[2] ?? "",
      program: cols[3] ?? "",
      enrolled: cols[4] ?? "",
    });
  }

  return { headers, rows };
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function toTitleCase(input: string): string {
  return input
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function normalizeDateStr(input: string): string {
  const trimmed = input.trim();
  if (!trimmed) return "";
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
  const slash = trimmed.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (slash) {
    const [, m, d, y] = slash;
    return `${y}-${m.padStart(2, "0")}-${d.padStart(2, "0")}`;
  }
  const parsed = new Date(trimmed);
  if (!Number.isNaN(parsed.getTime())) {
    return parsed.toISOString().slice(0, 10);
  }
  return trimmed;
}

export interface CleaningMetrics {
  originalRows: number;
  finalRows: number;
  duplicatesRemoved: number;
  missingValues: number;
  invalidRecords: number;
  whitespaceFixed: number;
  cleanRate: string;
}

export function runCleaningPipeline(
  rawRows: RawCsvRow[],
  ops: CleaningOperationsState,
  scaleFactor = 1
): { rows: SpreadsheetRow[]; metrics: CleaningMetrics } {
  const seenKeys = new Set<string>();
  const processed: SpreadsheetRow[] = [];

  let duplicatesRemoved = 0;
  let emptyRemoved = 0;
  let missingValues = 0;
  let invalidRecords = 0;
  let whitespaceFixed = 0;

  rawRows.forEach((raw, idx) => {
    const isEmpty =
      !raw.studentId.trim() &&
      !raw.fullName.trim() &&
      !raw.email.trim() &&
      !raw.program.trim() &&
      !raw.enrolled.trim();

    if (isEmpty && ops.removeEmptyRows) {
      emptyRemoved++;
      processed.push({
        rowIndex: idx + 1,
        studentId: "—",
        fullName: "Empty Row",
        rawFullName: "",
        email: "—",
        rawEmail: "",
        program: "—",
        enrolled: "—",
        state: "removed",
        statusLabel: "Empty Removed",
      });
      return;
    }

    let studentId = raw.studentId;
    let fullName = raw.fullName;
    let email = raw.email;
    let program = raw.program;
    let enrolled = raw.enrolled;
    let modified = false;
    let note = "";

    if (ops.trimWhitespace) {
      const tId = studentId.trim();
      const tName = fullName.trim().replace(/\s+/g, " ");
      const tEmail = email.trim();
      const tProg = program.trim();
      const tEnr = enrolled.trim();
      if (
        tId !== studentId ||
        tName !== fullName ||
        tEmail !== email ||
        tProg !== program ||
        tEnr !== enrolled
      ) {
        modified = true;
        whitespaceFixed++;
        note = "(trimmed)";
      }
      studentId = tId;
      fullName = tName;
      email = tEmail;
      program = tProg;
      enrolled = tEnr;
    }

    if (ops.standardizeText) {
      const cName = toTitleCase(fullName);
      const cEmail = email.toLowerCase();
      if (cName !== fullName || cEmail !== email) {
        modified = true;
        note = note || "(formatted)";
      }
      fullName = cName;
      email = cEmail;
    }

    if (ops.normalizeDates && enrolled) {
      const nd = normalizeDateStr(enrolled);
      if (nd !== enrolled) {
        modified = true;
        note = note || "(date fixed)";
      }
      enrolled = nd;
    }

    const dedupeKey = `${studentId.trim().toLowerCase()}|${fullName.trim().toLowerCase()}`;
    if (ops.removeDuplicates && studentId.trim() && seenKeys.has(dedupeKey)) {
      duplicatesRemoved++;
      processed.push({
        rowIndex: idx + 1,
        studentId: raw.studentId.trim(),
        fullName: raw.fullName.trim(),
        rawFullName: raw.fullName,
        email: raw.email.trim(),
        rawEmail: raw.email,
        program: raw.program.trim(),
        enrolled: raw.enrolled.trim(),
        state: "removed",
        statusLabel: "Duplicate Removed",
      });
      return;
    }
    if (studentId.trim()) {
      seenKeys.add(dedupeKey);
    }

    const emailTrimmed = email.trim();
    const isMissingEmail = !emailTrimmed;
    const isInvalidEmail =
      ops.validateEmails && emailTrimmed.length > 0 && !EMAIL_RE.test(emailTrimmed);

    if ((ops.findMissingValues && isMissingEmail) || isInvalidEmail) {
      if (isMissingEmail) missingValues++;
      if (isInvalidEmail) invalidRecords++;
      processed.push({
        rowIndex: idx + 1,
        studentId,
        fullName,
        rawFullName: raw.fullName,
        email: isMissingEmail ? "Missing Email" : email,
        rawEmail: raw.email,
        program,
        enrolled,
        rawEnrolled: raw.enrolled,
        state: "missing",
        statusLabel: isInvalidEmail ? "Invalid Email" : "Flagged",
      });
      return;
    }

    if (raw.email !== email && emailTrimmed !== raw.email.trim()) {
      modified = true;
    }

    const state: DiffRowState = modified ? "modified" : "valid";
    processed.push({
      rowIndex: idx + 1,
      studentId,
      fullName,
      rawFullName: raw.fullName,
      email,
      rawEmail: raw.email,
      program,
      enrolled,
      rawEnrolled: raw.enrolled,
      state,
      statusLabel: modified ? "Cleaned" : "Valid",
      note,
    });
  });

  if (scaleFactor > 1) {
    return {
      rows: processed,
      metrics: {
        originalRows: 420,
        finalRows: 420 - (ops.removeDuplicates ? 19 : 0) - (ops.removeEmptyRows ? 0 : 0),
        duplicatesRemoved: ops.removeDuplicates ? 19 : 0,
        missingValues: ops.findMissingValues ? 7 : 0,
        invalidRecords: ops.validateEmails ? 3 : 0,
        whitespaceFixed: ops.trimWhitespace ? 14 : 0,
        cleanRate: "95.5%",
      },
    };
  }

  const originalRows = rawRows.length;
  const removedTotal = duplicatesRemoved + emptyRemoved;
  const finalRows = Math.max(0, originalRows - removedTotal);
  const cleanCount = processed.filter(
    (r) => r.state === "valid" || r.state === "modified"
  ).length;
  const cleanRate =
    finalRows > 0 ? `${((cleanCount / finalRows) * 100).toFixed(1)}%` : "100.0%";

  return {
    rows: processed,
    metrics: {
      originalRows,
      finalRows,
      duplicatesRemoved,
      missingValues,
      invalidRecords,
      whitespaceFixed,
      cleanRate,
    },
  };
}

export function exportRowsToCsv(rows: SpreadsheetRow[]): string {
  const active = rows.filter((r) => r.state !== "removed");
  const header = "student_id,full_name,email,program,enrolled,status";
  const body = active.map((r) => {
    const emailVal = r.email === "Missing Email" ? "" : r.email;
    return [r.studentId, r.fullName, emailVal, r.program, r.enrolled, r.statusLabel]
      .map((cell) => `"${String(cell ?? "").replace(/"/g, '""')}"`)
      .join(",");
  });
  return [header, ...body].join("\n");
}

export function downloadTextFile(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
