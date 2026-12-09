import React, { useMemo, useRef, useState } from "react";
import { useWorkspace } from "../context/WorkspaceContext";
import { isJsonObject, postAiRequest } from "../services/aiApi";
import type { CleaningOperationsState, DiffRowState } from "../types/loopless";
import {
  downloadTextFile,
  exportRowsToCsv,
  parseCsvText,
  runCleaningPipeline,
} from "../utils/csvEngine";

const OPERATION_LABELS: {
  key: keyof CleaningOperationsState;
  label: string;
}[] = [
  { key: "removeDuplicates", label: "Remove Duplicates" },
  { key: "removeEmptyRows", label: "Remove Empty Rows" },
  { key: "findMissingValues", label: "Find Missing Values" },
  { key: "trimWhitespace", label: "Trim Whitespace" },
  { key: "standardizeText", label: "Standardize Text" },
  { key: "normalizeDates", label: "Normalize Dates" },
  { key: "validateEmails", label: "Validate Emails" },
  { key: "filterColumns", label: "Filter Columns" },
];

export const DataCleanerView: React.FC = () => {
  const {
    setSidebarOpen,
    showToast,
    csvFilename,
    csvSizeLabel,
    rawCsvRows,
    isSampleDataset,
    loadCsvDataset,
    cleaningOps,
    setCleaningOps,
    runAutomationByName,
  } = useWorkspace();

  const [viewMode, setViewMode] = useState<"diff" | "before" | "after">("diff");
  const [rowFilter, setRowFilter] = useState<"all" | "modified" | "removed" | "missing">(
    "all"
  );
  const [selectedRowIdx, setSelectedRowIdx] = useState<number | null>(1);
  const [previousOpsSnapshot, setPreviousOpsSnapshot] =
    useState<CleaningOperationsState>(cleaningOps);
  const [aiPrompt, setAiPrompt] = useState(
    "Remove duplicate student IDs, trim whitespace on names, and flag missing emails."
  );
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiPlanSummary, setAiPlanSummary] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const pipelineResult = useMemo(
    () => runCleaningPipeline(rawCsvRows, cleaningOps, isSampleDataset ? 52 : 1),
    [rawCsvRows, cleaningOps, isSampleDataset]
  );

  const { rows: processedRows, metrics } = pipelineResult;

  const activeOpsCount = useMemo(
    () => Object.values(cleaningOps).filter(Boolean).length,
    [cleaningOps]
  );

  const visibleRows = useMemo(() => {
    let base = processedRows;
    if (viewMode === "after") {
      base = processedRows.filter((r) => r.state !== "removed");
    }
    if (rowFilter === "all") return base;
    return base.filter((r) => r.state === rowFilter);
  }, [processedRows, viewMode, rowFilter]);

  const handleToggleOp = (key: keyof CleaningOperationsState) => {
    setPreviousOpsSnapshot(cleaningOps);
    setCleaningOps((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const parsed = parseCsvText(text);
    if (parsed.rows.length === 0) {
      showToast("The uploaded CSV contained no data rows.");
      e.target.value = "";
      return;
    }
    const kb = Math.max(1, Math.round(file.size / 1024));
    loadCsvDataset(file.name, `${kb} KB`, parsed.rows, false);
    setSelectedRowIdx(1);
    showToast(`Loaded ${file.name} (${parsed.rows.length} rows).`);
    e.target.value = "";
  };

  const handleGenerateCleaningPlan = async () => {
    const trimmed = aiPrompt.trim();
    if (!trimmed) {
      showToast("Describe the cleaning rules you want to apply.");
      return;
    }
    setAiLoading(true);
    setAiError(null);
    try {
      const headers = ["student_id", "full_name", "email", "program", "enrolled"];
      const data = await postAiRequest("/api/ai/cleaning-plan", {
        instruction: trimmed,
        columns: headers,
      });
      if (isJsonObject(data.operations)) {
        const validOperations: Partial<CleaningOperationsState> = {};
        for (const key of Object.keys(cleaningOps) as (keyof CleaningOperationsState)[]) {
          if (typeof data.operations[key] === "boolean") {
            validOperations[key] = data.operations[key];
          }
        }
        setPreviousOpsSnapshot(cleaningOps);
        setCleaningOps((prev) => ({ ...prev, ...validOperations }));
      }
      setAiPlanSummary(
        typeof data.summary === "string"
          ? data.summary
          : "Updated cleaning operations from your rules."
      );
      showToast("AI cleaning plan applied to operations.");
    } catch (err) {
      const message = err instanceof Error ? err.message : "AI cleaning plan failed.";
      setAiError(message);
      showToast(message);
    } finally {
      setAiLoading(false);
    }
  };

  const handlePreviewChanges = () => {
    setViewMode("diff");
    setRowFilter("all");
    showToast(
      `Previewing ${metrics.originalRows} → ${metrics.finalRows} rows (${metrics.duplicatesRemoved} duplicates, ${metrics.missingValues} missing).`
    );
  };

  const handleUndoChanges = () => {
    setCleaningOps(previousOpsSnapshot);
    showToast("Reverted last cleaning rule change.");
  };

  const handleApplyCleaning = () => {
    const exec = runAutomationByName(
      "Student Data Cleanup",
      aiPrompt || "Apply Smart Data Cleaner rules"
    );
    showToast(
      `Cleaning applied (${exec.id}): ${metrics.finalRows} valid rows ready for export.`
    );
  };

  const handleDownloadCsv = () => {
    const csvOut = exportRowsToCsv(processedRows);
    const outName = csvFilename.replace(/\.csv$/i, "") + "_cleaned.csv";
    downloadTextFile(outName, csvOut, "text/csv;charset=utf-8");
    showToast(`Downloaded ${outName}.`);
  };

  const handleDownloadReport = () => {
    const flagged = processedRows.filter(
      (r) => r.state === "missing" || r.state === "removed"
    );
    const lines = [
      `LoopLess Cleaning Audit Report`,
      `Dataset: ${csvFilename} (${csvSizeLabel})`,
      `Generated: ${new Date().toISOString()}`,
      ``,
      `Summary Metrics:`,
      `- Original Rows: ${metrics.originalRows}`,
      `- Final Rows: ${metrics.finalRows}`,
      `- Duplicates Removed: ${metrics.duplicatesRemoved}`,
      `- Missing Values: ${metrics.missingValues}`,
      `- Invalid Records: ${metrics.invalidRecords}`,
      `- Whitespace Fixed: ${metrics.whitespaceFixed}`,
      `- Clean Rate: ${metrics.cleanRate}`,
      ``,
      `Flagged & Removed Preview Rows:`,
      ...flagged.map(
        (r) =>
          `Row ${r.rowIndex}: [${r.statusLabel}] ${r.studentId} | ${r.fullName} | ${r.email}`
      ),
    ];
    const outName = csvFilename.replace(/\.csv$/i, "") + "_audit_report.txt";
    downloadTextFile(outName, lines.join("\n"), "text/plain;charset=utf-8");
    showToast(`Downloaded ${outName}.`);
  };

  const rowClasses = (state: DiffRowState, isSelected: boolean, idx: number) => {
    if (isSelected) {
      return "bg-active-nav/40 ring-1 ring-inset ring-electric-indigo cursor-pointer";
    }
    if (state === "removed") {
      return "bg-error/10 hover:bg-error/15 cursor-pointer";
    }
    return `${
      idx % 2 === 0 ? "bg-card-navy" : "bg-deep-navy"
    } hover:bg-elevated-navy cursor-pointer`;
  };

  return (
    <div className="flex-1 min-w-0 flex flex-col">
      <header className="h-[72px] shrink-0 bg-sidebar-navy border-b border-border-subtle px-5 lg:px-8 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open navigation"
            className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded bg-deep-navy border border-border-subtle text-text-secondary"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              menu
            </span>
          </button>
          <div className="flex flex-col min-w-0">
            <h1 className="font-headline text-headline-md text-text-primary truncate">
              Smart Data Cleaner
            </h1>
            <p className="hidden md:block font-label text-label-sm text-text-secondary truncate">
              Clean, organize and transform your data effortlessly.
            </p>
          </div>
        </div>
        <span className="hidden sm:inline-flex items-center gap-2 px-3 py-1.5 rounded bg-deep-navy border border-border-subtle font-mono text-mono-sm text-electric-cyan">
          {csvFilename} · {csvSizeLabel}
        </span>
      </header>

      <main className="flex-1 p-5 sm:p-6 lg:p-7 flex flex-col gap-5 max-w-[1600px] w-full mx-auto">
        <input
          ref={fileInputRef}
          type="file"
          accept=".csv,.tsv,.txt"
          className="hidden"
          onChange={handleFileUpload}
        />

        {/* 1. Compact CSV Upload & File Summary Bar */}
        <section
          aria-label="Uploaded dataset"
          className="bg-card-navy border border-border-subtle rounded-lg px-4 py-3 flex flex-wrap items-center justify-between gap-3"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-md bg-deep-navy border border-electric-cyan/40 flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[18px] text-electric-cyan" aria-hidden="true">
                table_chart
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 min-w-0">
              <span className="font-label text-label-lg text-text-primary">{csvFilename}</span>
              <span className="font-mono text-mono-sm text-text-secondary tabular-nums">
                {metrics.originalRows} rows · 6 columns · {csvSizeLabel}
              </span>
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-deep-navy border border-success/40 font-label text-label-sm text-success">
                <span className="w-1.5 h-1.5 rounded-full bg-success" aria-hidden="true" />
                <span>Loaded</span>
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-elevated-navy border border-border-subtle font-label text-label-sm text-text-primary hover:border-electric-cyan transition-colors"
            >
              <span className="material-symbols-outlined text-[16px] text-electric-cyan" aria-hidden="true">
                upload_file
              </span>
              <span>Replace CSV</span>
            </button>
          </div>
        </section>

        {/* 2. Result Summary + Before/After Comparison */}
        <section aria-label="Cleaning summary" className="flex flex-col gap-3">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 items-stretch">
            <article className="bg-card-navy border border-border-subtle rounded-lg px-4 py-3 flex flex-col gap-0.5">
              <span className="font-label text-label-sm text-text-secondary">Original Rows</span>
              <span className="font-headline text-headline-md text-text-primary tabular-nums">
                {metrics.originalRows}
              </span>
            </article>
            <article className="bg-card-navy border border-border-subtle rounded-lg px-4 py-3 flex flex-col gap-0.5">
              <span className="font-label text-label-sm text-text-secondary">Final Rows</span>
              <span className="font-headline text-headline-md text-success tabular-nums">
                {metrics.finalRows}
              </span>
            </article>
            <article className="bg-card-navy border border-border-subtle rounded-lg px-4 py-3 flex flex-col gap-0.5">
              <span className="font-label text-label-sm text-text-secondary">
                Duplicates Removed
              </span>
              <span className="font-headline text-headline-md text-electric-cyan tabular-nums">
                {metrics.duplicatesRemoved}
              </span>
            </article>
            <article className="bg-card-navy border border-border-subtle rounded-lg px-4 py-3 flex flex-col gap-0.5">
              <span className="font-label text-label-sm text-text-secondary">
                Missing Values
              </span>
              <span className="font-headline text-headline-md text-warning tabular-nums">
                {metrics.missingValues}
              </span>
            </article>
            <article className="bg-card-navy border border-border-subtle rounded-lg px-4 py-3 flex flex-col gap-0.5">
              <span className="font-label text-label-sm text-text-secondary">
                Invalid Records
              </span>
              <span className="font-headline text-headline-md text-error tabular-nums">
                {metrics.invalidRecords}
              </span>
            </article>
          </div>

          <div className="bg-deep-navy border border-border-subtle rounded-lg px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3 text-body-md font-body">
              <span className="inline-flex items-center gap-1.5 font-label text-label-sm uppercase tracking-wider text-text-secondary">
                <span className="material-symbols-outlined text-[16px] text-text-secondary" aria-hidden="true">
                  compare_arrows
                </span>
                <span>Before / After</span>
              </span>
              <span className="text-text-secondary tabular-nums">
                Before: <span className="text-text-primary">{metrics.originalRows} rows</span> ·{" "}
                {metrics.duplicatesRemoved} duplicates · {metrics.whitespaceFixed} whitespace issues
              </span>
              <span className="material-symbols-outlined text-[16px] text-electric-cyan" aria-hidden="true">
                arrow_forward
              </span>
              <span className="text-text-secondary tabular-nums">
                After:{" "}
                <span className="text-success font-medium">{metrics.finalRows} valid rows</span> · 0
                duplicates ·{" "}
                <span className="text-warning">{metrics.missingValues} missing emails flagged</span>
              </span>
            </div>
            <span className="font-mono text-mono-sm text-neon-cyan tabular-nums">
              {metrics.cleanRate} clean rate
            </span>
          </div>
        </section>

        {/* 3. Main Workspace: Spreadsheet Area + Right Cleaning Assistant */}
        <div className="flex-1 flex flex-col xl:flex-row gap-5 items-stretch min-h-0">
          <div className="flex-1 min-w-0 flex flex-col gap-4">
            {/* Compact Cleaning Operations Bar */}
            <section
              aria-label="Cleaning operations"
              className="bg-card-navy border border-border-subtle rounded-lg p-3.5 flex flex-col gap-2.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-[18px] text-electric-cyan" aria-hidden="true">
                    tune
                  </span>
                  <h2 className="font-label text-label-lg text-text-primary">
                    Cleaning Operations
                  </h2>
                </div>
                <span className="font-mono text-mono-sm text-neon-cyan tabular-nums">
                  {activeOpsCount} of 8 active
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {OPERATION_LABELS.map((op) => (
                  <label
                    key={op.key}
                    className="inline-flex items-center gap-2 px-3 py-1.5 rounded bg-deep-navy border border-border-subtle hover:border-electric-cyan cursor-pointer transition-colors"
                  >
                    <input
                      type="checkbox"
                      checked={cleaningOps[op.key]}
                      onChange={() => handleToggleOp(op.key)}
                      className="rounded bg-card-navy border-border-subtle text-electric-cyan focus:ring-neon-cyan"
                    />
                    <span className="font-label text-label-sm text-text-primary">{op.label}</span>
                  </label>
                ))}
              </div>
            </section>

            {/* Spreadsheet Preview */}
            <section
              aria-label="Spreadsheet preview"
              className="flex-1 bg-card-navy border border-border-subtle rounded-lg overflow-hidden flex flex-col"
            >
              <div className="px-4 py-3 bg-deep-navy border-b border-border-subtle flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <div
                    className="inline-flex items-center gap-1 p-1 rounded-md bg-card-navy border border-border-subtle"
                    role="group"
                    aria-label="Spreadsheet view mode"
                  >
                    {(["diff", "before", "after"] as const).map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => setViewMode(mode)}
                        className={`px-2.5 py-1 rounded font-label text-label-sm transition-colors ${
                          viewMode === mode
                            ? "bg-active-nav text-neon-cyan"
                            : "text-text-secondary hover:text-text-primary"
                        }`}
                      >
                        {mode === "diff" ? "Diff View" : mode === "before" ? "Before" : "After"}
                      </button>
                    ))}
                  </div>

                  <div className="inline-flex items-center gap-1.5 ml-1">
                    {(
                      [
                        { id: "all", label: `All (${processedRows.length})` },
                        { id: "modified", label: "Modified" },
                        { id: "removed", label: "Removed" },
                        { id: "missing", label: "Missing" },
                      ] as const
                    ).map((flt) => (
                      <button
                        key={flt.id}
                        type="button"
                        onClick={() => setRowFilter(flt.id)}
                        className={`px-2.5 py-1 rounded font-label text-label-sm transition-colors ${
                          rowFilter === flt.id
                            ? "bg-elevated-navy border border-electric-cyan/40 text-text-primary"
                            : "bg-card-navy border border-border-subtle text-text-secondary hover:text-text-primary"
                        }`}
                      >
                        {flt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Color Legend */}
                <div className="flex flex-wrap items-center gap-3 font-label text-label-sm">
                  <span className="inline-flex items-center gap-1.5 text-neon-cyan">
                    <span
                      className="w-2.5 h-2.5 rounded-sm bg-electric-cyan/25 border border-electric-cyan"
                      aria-hidden="true"
                    />
                    Modified
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-error">
                    <span
                      className="w-2.5 h-2.5 rounded-sm bg-error/20 border border-error"
                      aria-hidden="true"
                    />
                    Removed
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-warning">
                    <span
                      className="w-2.5 h-2.5 rounded-sm bg-warning/20 border border-warning"
                      aria-hidden="true"
                    />
                    Missing
                  </span>
                </div>
              </div>

              <div className="overflow-auto max-h-[430px] flex-1">
                <table className="w-full min-w-[780px] text-left border-collapse">
                  <thead className="sticky top-0 z-10 bg-deep-navy border-b border-border-subtle shadow-[0_1px_0_var(--border)]">
                    <tr>
                      <th className="w-12 px-3 py-2.5 font-mono text-mono-sm text-text-secondary border-r border-border-subtle">
                        #
                      </th>
                      <th className="px-3.5 py-2.5 font-label text-label-sm uppercase tracking-wider text-text-secondary border-r border-border-subtle">
                        Student ID
                      </th>
                      <th className="px-3.5 py-2.5 font-label text-label-sm uppercase tracking-wider text-text-secondary border-r border-border-subtle">
                        Full Name
                      </th>
                      <th className="px-3.5 py-2.5 font-label text-label-sm uppercase tracking-wider text-text-secondary border-r border-border-subtle">
                        Email
                      </th>
                      {!cleaningOps.filterColumns && (
                        <>
                          <th className="px-3.5 py-2.5 font-label text-label-sm uppercase tracking-wider text-text-secondary border-r border-border-subtle">
                            Program
                          </th>
                          <th className="px-3.5 py-2.5 font-label text-label-sm uppercase tracking-wider text-text-secondary border-r border-border-subtle">
                            Enrolled
                          </th>
                        </>
                      )}
                      <th className="px-3.5 py-2.5 font-label text-label-sm uppercase tracking-wider text-text-secondary">
                        Status
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-subtle font-body text-body-md">
                    {visibleRows.map((row, idx) => {
                      const isSelected = selectedRowIdx === row.rowIndex;
                      const isRemoved = row.state === "removed" && viewMode !== "before";
                      const isMissing = row.state === "missing";
                      const isModified = row.state === "modified" && viewMode !== "before";

                      const displayName =
                        viewMode === "before" && row.rawFullName !== undefined
                          ? row.rawFullName || "Empty Row"
                          : row.fullName;

                      const displayEmail =
                        viewMode === "before" && row.rawEmail !== undefined
                          ? row.rawEmail || "—"
                          : row.email;

                      const nameModified =
                        isModified &&
                        row.rawFullName !== undefined &&
                        row.rawFullName !== row.fullName;
                      const emailModified =
                        isModified &&
                        row.rawEmail !== undefined &&
                        row.rawEmail !== row.email;

                      return (
                        <tr
                          key={`${row.rowIndex}-${idx}`}
                          onClick={() => setSelectedRowIdx(row.rowIndex)}
                          className={rowClasses(
                            viewMode === "before" ? "valid" : row.state,
                            isSelected,
                            idx
                          )}
                        >
                          <td
                            className={`px-3 py-2.5 font-mono text-mono-sm tabular-nums border-r border-border-subtle ${
                              isRemoved
                                ? "text-error"
                                : isSelected
                                ? "text-neon-cyan"
                                : "text-text-secondary"
                            }`}
                          >
                            {row.rowIndex}
                          </td>
                          <td
                            className={`px-3.5 py-2.5 font-mono text-mono-sm border-r border-border-subtle ${
                              isRemoved
                                ? "text-error line-through"
                                : "text-text-primary"
                            }`}
                          >
                            {row.studentId || "—"}
                          </td>
                          <td
                            className={`px-3.5 py-2.5 border-r border-border-subtle ${
                              isRemoved
                                ? "text-text-secondary line-through"
                                : nameModified
                                ? "bg-electric-cyan/15 text-neon-cyan border border-electric-indigo"
                                : "text-text-primary"
                            }`}
                          >
                            {displayName}
                            {nameModified && viewMode === "diff" && row.note && (
                              <span className="font-mono text-mono-sm text-electric-cyan ml-1.5">
                                {row.note}
                              </span>
                            )}
                          </td>
                          <td
                            className={`px-3.5 py-2.5 border-r border-border-subtle ${
                              isRemoved
                                ? "text-text-secondary line-through"
                                : isMissing && viewMode !== "before"
                                ? "bg-warning/15 text-warning"
                                : emailModified
                                ? "bg-electric-cyan/15 text-neon-cyan"
                                : "text-text-primary"
                            }`}
                          >
                            {isMissing && viewMode !== "before" ? (
                              <span className="inline-flex items-center gap-1 font-label text-label-sm">
                                <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                                  warning
                                </span>
                                {displayEmail}
                              </span>
                            ) : (
                              displayEmail
                            )}
                          </td>
                          {!cleaningOps.filterColumns && (
                            <>
                              <td
                                className={`px-3.5 py-2.5 border-r border-border-subtle ${
                                  isRemoved
                                    ? "text-text-secondary line-through"
                                    : "text-text-primary"
                                }`}
                              >
                                {row.program || "—"}
                              </td>
                              <td
                                className={`px-3.5 py-2.5 font-mono text-mono-sm tabular-nums border-r border-border-subtle ${
                                  isRemoved
                                    ? "text-text-secondary line-through"
                                    : "text-text-primary"
                                }`}
                              >
                                {row.enrolled || "—"}
                              </td>
                            </>
                          )}
                          <td
                            className={`px-3.5 py-2.5 font-label text-label-sm ${
                              viewMode === "before"
                                ? "text-text-secondary"
                                : isRemoved
                                ? "text-error"
                                : isMissing
                                ? "text-warning"
                                : "text-success"
                            }`}
                          >
                            {viewMode === "before" ? "Raw" : row.statusLabel}
                          </td>
                        </tr>
                      );
                    })}
                    {visibleRows.length === 0 && (
                      <tr>
                        <td
                          colSpan={cleaningOps.filterColumns ? 5 : 7}
                          className="px-4 py-8 text-center font-body text-body-md text-text-secondary"
                        >
                          No rows match the active filter.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>

            {/* Bottom Action Bar */}
            <section
              aria-label="Cleaning actions"
              className="bg-card-navy border border-border-subtle rounded-lg px-4 py-3 flex flex-wrap items-center justify-between gap-3"
            >
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={handlePreviewChanges}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded bg-elevated-navy border border-border-subtle font-label text-label-md text-text-primary hover:border-electric-cyan transition-colors"
                >
                  <span className="material-symbols-outlined text-[18px] text-electric-cyan" aria-hidden="true">
                    visibility
                  </span>
                  <span>Preview Changes</span>
                </button>
                <button
                  type="button"
                  onClick={handleUndoChanges}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded bg-elevated-navy border border-border-subtle font-label text-label-md text-text-primary hover:border-electric-indigo transition-colors"
                >
                  <span className="material-symbols-outlined text-[18px] text-text-secondary" aria-hidden="true">
                    undo
                  </span>
                  <span>Undo Changes</span>
                </button>
                <button
                  type="button"
                  onClick={handleApplyCleaning}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-gradient-to-r from-hero-indigo to-electric-indigo font-label text-label-md text-text-primary hover:shadow-[0_0_24px_rgba(99,102,241,0.35)] transition-all"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    check
                  </span>
                  <span>Apply Cleaning</span>
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleDownloadCsv}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded bg-electric-cyan text-accent-foreground font-label text-label-md hover:bg-neon-cyan transition-colors"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    download
                  </span>
                  <span>Download Cleaned CSV</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadReport}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded bg-elevated-navy border border-border-subtle font-label text-label-md text-text-primary hover:border-success transition-colors"
                >
                  <span className="material-symbols-outlined text-[18px] text-success" aria-hidden="true">
                    summarize
                  </span>
                  <span>Download Cleaning Report</span>
                </button>
              </div>
            </section>
          </div>

          {/* Right-Side Cleaning Assistant Panel */}
          <aside
            aria-label="Cleaning Assistant"
            className="w-full xl:w-[300px] shrink-0 bg-card-navy border border-border-subtle rounded-lg p-4 sm:p-5 flex flex-col justify-between gap-5"
          >
            <div className="flex flex-col gap-4">
              <div className="flex items-center justify-between pb-3 border-b border-border-subtle">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-[20px] text-electric-cyan" aria-hidden="true">
                    auto_awesome
                  </span>
                  <h2 className="font-title text-title-md text-text-primary">Cleaning Assistant</h2>
                </div>
                <span className="w-2 h-2 rounded-full bg-electric-cyan" aria-hidden="true" />
              </div>

              <div className="flex flex-col gap-2">
                <label
                  htmlFor="ai-clean-prompt"
                  className="font-label text-label-md text-text-primary"
                >
                  Describe cleaning rules
                </label>
                <textarea
                  id="ai-clean-prompt"
                  rows={3}
                  value={aiPrompt}
                  onChange={(e) => setAiPrompt(e.target.value)}
                  placeholder="Describe how you want your data cleaned..."
                  className="w-full rounded-md bg-deep-navy border border-border-subtle p-3 text-body-md text-text-primary placeholder:text-text-secondary focus:border-electric-cyan focus:outline-none focus-visible:ring-2 focus-visible:ring-neon-cyan resize-none"
                />
                <button
                  type="button"
                  onClick={handleGenerateCleaningPlan}
                  disabled={aiLoading}
                  className="w-full py-2.5 rounded-md bg-electric-cyan text-accent-foreground font-label text-label-md hover:bg-neon-cyan transition-colors disabled:opacity-60"
                >
                  {aiLoading ? "Generating Plan..." : "Generate Cleaning Plan"}
                </button>
                {aiError && (
                  <p className="font-label text-label-sm text-error">{aiError}</p>
                )}
                {aiPlanSummary && !aiError && (
                  <p className="font-label text-label-sm text-success">{aiPlanSummary}</p>
                )}
              </div>

              {/* AI Detected Issues */}
              <div className="flex flex-col gap-2 pt-2 border-t border-border-subtle">
                <span className="font-label text-label-sm uppercase tracking-wider text-electric-cyan">
                  Detected Issues
                </span>
                <div className="bg-deep-navy border border-border-subtle rounded-md p-3 flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <span className="font-label text-label-sm text-text-primary">
                      Duplicate student_id
                    </span>
                    <span className="font-mono text-mono-sm text-error tabular-nums">
                      {metrics.duplicatesRemoved} rows
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="font-label text-label-sm text-text-primary">
                      Missing email address
                    </span>
                    <span className="font-mono text-mono-sm text-warning tabular-nums">
                      {metrics.missingValues} rows
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="font-label text-label-sm text-text-primary">
                      Trailing whitespace
                    </span>
                    <span className="font-mono text-mono-sm text-neon-cyan tabular-nums">
                      {metrics.whitespaceFixed} cells
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-deep-navy border border-border-subtle rounded-md p-3 flex items-start gap-2">
              <span
                className="material-symbols-outlined text-[16px] text-success shrink-0 mt-0.5"
                aria-hidden="true"
              >
                shield
              </span>
              <p className="font-label text-label-sm text-text-secondary">
                Original file is never overwritten. Exports create a clean copy + audit report.
              </p>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
};
