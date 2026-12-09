import React, { useEffect, useRef, useState } from "react";
import { useWorkspace } from "../context/WorkspaceContext";
import { exportRowsToCsv, downloadTextFile, parseCsvText, runCleaningPipeline } from "../utils/csvEngine";
import { isJsonObject, postAiRequest } from "../services/aiApi";
import type { AIWorkflowPlan } from "../types/loopless";

type PlanState = "ready" | "running" | "completed";

function isAIWorkflowPlan(value: unknown): value is AIWorkflowPlan {
  if (
    !isJsonObject(value) ||
    typeof value.title !== "string" ||
    typeof value.understanding !== "string" ||
    typeof value.requiredInputs !== "string" ||
    typeof value.expectedOutputs !== "string" ||
    typeof value.estimatedTime !== "string" ||
    !Array.isArray(value.steps)
  ) {
    return false;
  }

  return value.steps.every(
    (step) =>
      isJsonObject(step) &&
      typeof step.title === "string" &&
      typeof step.description === "string" &&
      typeof step.category === "string" &&
      typeof step.icon === "string"
  );
}

export const AIAssistantView: React.FC = () => {
  const {
    navigate,
    setSidebarOpen,
    showToast,
    pendingAiPrompt,
    setPendingAiPrompt,
    aiPlan,
    setAiPlan,
    csvFilename,
    csvSizeLabel,
    rawCsvRows,
    isSampleDataset,
    loadCsvDataset,
    cleaningOps,
    savePlanAsAutomation,
    loadPlanIntoBuilder,
    runAutomationByName,
    settings,
  } = useWorkspace();

  const [showEmptyState, setShowEmptyState] = useState(false);
  const [planState, setPlanState] = useState<PlanState>("ready");
  const [activeRunningStep, setActiveRunningStep] = useState(3);
  const [runningPercent, setRunningPercent] = useState(60);
  const [runningLabel, setRunningLabel] = useState(
    "Running Step 3 of 5 · Identifying missing email addresses..."
  );

  const [lastUserMessage, setLastUserMessage] = useState(
    "Clean my uploaded student registration CSV, remove duplicate records, find missing email addresses, and draft personalized reminders."
  );
  const [attachmentVisible, setAttachmentVisible] = useState(true);
  const [chatInput, setChatInput] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [lastLatency, setLastLatency] = useState("1.2s");

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const timersRef = useRef<number[]>([]);

  const initials =
    settings.fullName
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() ?? "")
      .join("") || "L";

  const clearRunTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  useEffect(() => {
    return () => clearRunTimers();
  }, []);

  const generatePlanWithGemini = async (promptText: string) => {
    const trimmed = promptText.trim();
    if (!trimmed) return;

    setApiError(null);
    setIsGenerating(true);
    setShowEmptyState(false);
    setLastUserMessage(trimmed);

    const startTime = performance.now();
    try {
      const data = await postAiRequest("/api/ai/plan", {
        prompt: trimmed,
        attachmentName: attachmentVisible ? csvFilename : undefined,
        attachmentColumns: ["student_id", "full_name", "email", "program", "enrolled"],
        attachmentRowCount: isSampleDataset ? 420 : rawCsvRows.length,
      });

      if (!isAIWorkflowPlan(data.plan)) {
        throw new Error("The AI service returned a workflow plan in an invalid format.");
      }
      const generated = data.plan;
      if (generated && Array.isArray(generated.steps) && generated.steps.length > 0) {
        setAiPlan(generated);
        setPlanState("ready");
        const elapsed = ((performance.now() - startTime) / 1000).toFixed(1);
        setLastLatency(`${elapsed}s`);
        showToast("AI Assistant generated an updated workflow plan.");
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Unable to reach AI Assistant.";
      setApiError(msg);
      showToast(msg);
    } finally {
      setIsGenerating(false);
    }
  };

  useEffect(() => {
    if (pendingAiPrompt) {
      const p = pendingAiPrompt;
      setPendingAiPrompt("");
      setChatInput(p);
      void generatePlanWithGemini(p);
    }
  }, [pendingAiPrompt]);

  const handleStateSwitch = (target: PlanState) => {
    clearRunTimers();
    setPlanState(target);
    if (target === "running") {
      const total = aiPlan.steps.length || 5;
      const mid = Math.max(1, Math.ceil(total * 0.6));
      setActiveRunningStep(mid);
      setRunningPercent(60);
      setRunningLabel(
        `Running Step ${mid} of ${total} · ${
          aiPlan.steps[mid - 1]?.title || "Processing dataset"
        }...`
      );
    }
  };

  const handleNewChat = () => {
    clearRunTimers();
    setShowEmptyState(true);
    setLastUserMessage("");
    setChatInput("");
    setAttachmentVisible(false);
    setApiError(null);
    setPlanState("ready");
  };

  const handleApproveExecute = () => {
    clearRunTimers();
    const total = aiPlan.steps.length || 5;
    setPlanState("running");
    setActiveRunningStep(1);
    setRunningPercent(25);
    setRunningLabel(`Running Step 1 of ${total} · ${aiPlan.steps[0]?.title || "Starting"}...`);
    showToast("Executing approved workflow...");

    const t1 = window.setTimeout(() => {
      const mid = Math.max(2, Math.ceil(total * 0.6));
      setActiveRunningStep(mid);
      setRunningPercent(60);
      setRunningLabel(
        `Running Step ${mid} of ${total} · ${aiPlan.steps[mid - 1]?.title || "Processing"}...`
      );
    }, 650);

    const t2 = window.setTimeout(() => {
      setActiveRunningStep(total);
      setRunningPercent(92);
      setRunningLabel(
        `Running Step ${total} of ${total} · ${
          aiPlan.steps[total - 1]?.title || "Packaging outputs"
        }...`
      );
    }, 1300);

    const t3 = window.setTimeout(() => {
      setPlanState("completed");
      runAutomationByName(aiPlan.title, lastUserMessage);
      showToast(
        `Workflow completed. ${isSampleDataset ? 420 : rawCsvRows.length} rows processed.`
      );
    }, 1950);

    timersRef.current = [t1, t2, t3];
  };

  const handleDownloadResults = () => {
    const result = runCleaningPipeline(rawCsvRows, cleaningOps, isSampleDataset ? 1 : 1);
    const csv = exportRowsToCsv(result.rows);
    downloadTextFile("student_roster_cleaned.csv", csv, "text/csv;charset=utf-8;");
    showToast("Downloaded student_roster_cleaned.csv.");
  };

  const handleFileAttach = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const parsed = parseCsvText(text);
    const kb = Math.max(1, Math.round(file.size / 1024));
    loadCsvDataset(file.name, `${kb} KB`, parsed.rows, false);
    setAttachmentVisible(true);
    showToast(`Attached ${file.name} (${parsed.rows.length} rows).`);
    e.target.value = "";
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const text = chatInput.trim();
    if (!text) {
      showToast("Describe a task you want to automate first.");
      return;
    }
    setChatInput("");
    void generatePlanWithGemini(text);
  };

  const rowDisplayCount = isSampleDataset ? 420 : rawCsvRows.length;

  return (
    <div className="flex-1 min-w-0 flex flex-col">
      <header className="h-[72px] shrink-0 bg-sidebar-navy border-b border-border-subtle px-5 lg:px-8 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open navigation"
            className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded bg-deep-navy border border-border-subtle text-text-secondary hover:bg-elevated-navy hover:text-text-primary"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              menu
            </span>
          </button>
          <div className="flex flex-col min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="font-headline text-headline-md text-text-primary truncate">
                AI Assistant
              </h1>
              <span className="hidden sm:inline-flex items-center gap-1.5 font-label text-label-sm text-text-secondary">
                <span aria-hidden="true">/</span>
                <span>Natural Language Builder</span>
              </span>
            </div>
            <p className="hidden md:block font-label text-label-sm text-text-secondary truncate">
              Tell LoopLess what you want to automate.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <span
            role="status"
            className="inline-flex items-center gap-1.5 h-10 px-3 rounded-full bg-active-nav border border-border-subtle text-neon-cyan shadow-[0_0_24px_rgba(34,211,238,0.16)]"
          >
            <span className="w-2 h-2 rounded-full bg-electric-cyan" aria-hidden="true" />
            <span className="font-label text-label-sm">AI Assistant Online</span>
          </span>
          <button
            type="button"
            onClick={() => {
              if (showEmptyState) {
                setShowEmptyState(false);
              } else {
                handleNewChat();
              }
            }}
            className="hidden sm:inline-flex items-center gap-1.5 h-10 px-3 rounded bg-deep-navy border border-border-subtle font-label text-label-md text-text-secondary hover:bg-elevated-navy hover:text-text-primary transition-colors"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              refresh
            </span>
            <span>{showEmptyState ? "Show Active Plan" : "New Chat"}</span>
          </button>
        </div>
      </header>

      <main className="flex-1 p-5 sm:p-7 lg:p-10 flex flex-col justify-between gap-8 max-w-6xl w-full mx-auto">
        {apiError && (
          <div className="bg-deep-navy border border-error/50 rounded-lg px-4 py-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-error">
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                error
              </span>
              <span className="font-body text-body-md">{apiError}</span>
            </div>
            <button
              type="button"
              onClick={() => setApiError(null)}
              className="font-label text-label-sm text-text-secondary hover:text-text-primary"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Empty State (Toggleable) */}
        {showEmptyState ? (
          <section className="flex flex-col items-center text-center gap-6 py-10">
            <div className="w-16 h-16 rounded-2xl bg-active-nav border border-electric-cyan/40 flex items-center justify-center shadow-[0_0_24px_rgba(34,211,238,0.22)]">
              <span className="material-symbols-outlined text-[32px] text-neon-cyan" aria-hidden="true">
                auto_awesome
              </span>
            </div>
            <div className="flex flex-col gap-2 max-w-lg">
              <h2 className="font-headline text-headline-lg text-text-primary">
                What can I help you automate?
              </h2>
              <p className="font-body text-body-md text-text-secondary">
                Describe your repetitive work. I&apos;ll break it into simple actions and create a
                structured workflow plan.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 w-full max-w-3xl text-left">
              {[
                "Clean my spreadsheet and remove duplicates.",
                "Generate personalized reminder messages.",
                "Organize records and identify missing information.",
                "Create a weekly productivity report.",
              ].map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => {
                    setChatInput(p);
                    void generatePlanWithGemini(p);
                  }}
                  className="bg-card-navy border border-border-subtle rounded-lg p-4 hover:bg-elevated-navy hover:border-electric-cyan transition-colors text-left"
                >
                  <span className="font-label text-label-lg text-text-primary">{p}</span>
                </button>
              ))}
            </div>
          </section>
        ) : (
          /* Active AI Conversation Workspace */
          <section className="flex flex-col gap-7">
            {/* User Message */}
            <div className="flex items-start justify-end gap-3.5">
              <div className="max-w-2xl flex flex-col items-end gap-2">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-mono-sm text-text-secondary tabular-nums">
                    Today, 09:42
                  </span>
                  <span className="font-label text-label-sm text-text-primary">
                    {settings.fullName}
                  </span>
                </div>
                <div className="bg-active-nav border border-electric-indigo/50 rounded-xl rounded-tr-sm px-5 py-4 shadow-[0_0_24px_rgba(99,102,241,0.12)] flex flex-col gap-3">
                  <p className="font-body text-body-md text-text-primary leading-relaxed">
                    {lastUserMessage}
                  </p>
                  {attachmentVisible && (
                    <div className="inline-flex items-center gap-2.5 self-start px-3 py-1.5 rounded-md bg-deep-navy border border-border-subtle">
                      <span className="material-symbols-outlined text-[16px] text-electric-cyan" aria-hidden="true">
                        description
                      </span>
                      <span className="font-mono text-mono-sm text-text-primary">{csvFilename}</span>
                      <span className="font-label text-label-sm text-text-secondary tabular-nums">
                        {rowDisplayCount} rows · {csvSizeLabel}
                      </span>
                    </div>
                  )}
                </div>
              </div>
              <div className="w-9 h-9 rounded-full bg-active-nav border border-electric-indigo/60 flex items-center justify-center shrink-0 mt-6">
                <span className="font-label text-label-sm text-neon-cyan">{initials}</span>
              </div>
            </div>

            {/* AI Response & Structured Workflow Plan Card */}
            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-deep-navy border border-electric-cyan/50 flex items-center justify-center shrink-0 mt-6 shadow-[0_0_24px_rgba(34,211,238,0.18)]">
                <span
                  className={`material-symbols-outlined text-[20px] text-electric-cyan ${
                    isGenerating ? "animate-spin" : ""
                  }`}
                  aria-hidden="true"
                >
                  {isGenerating ? "progress_activity" : "auto_awesome"}
                </span>
              </div>

              <div className="flex-1 min-w-0 flex flex-col gap-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-label text-label-sm text-neon-cyan">LoopLess AI</span>
                    <span className="font-mono text-mono-sm text-text-secondary tabular-nums">
                      {isGenerating ? "Generating plan..." : `Today, 09:42 · ${lastLatency}`}
                    </span>
                  </div>

                  {/* Interactive State Preview Switcher */}
                  <div
                    className="inline-flex items-center gap-1 p-1 rounded-md bg-deep-navy border border-border-subtle"
                    role="group"
                    aria-label="Workflow state preview"
                  >
                    {(["ready", "running", "completed"] as const).map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => handleStateSwitch(st)}
                        className={`px-2.5 py-1 rounded text-label-sm font-label transition-colors ${
                          planState === st
                            ? "bg-active-nav text-neon-cyan"
                            : "text-text-secondary hover:text-text-primary"
                        }`}
                      >
                        {st === "ready" ? "Plan Ready" : st === "running" ? "Running" : "Completed"}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Primary Visual Focus: AI-Generated Workflow Plan Card */}
                <div
                  className={`bg-card-navy border rounded-xl p-6 sm:p-7 shadow-[0_0_24px_rgba(34,211,238,0.08)] flex flex-col gap-6 transition-colors ${
                    planState === "running"
                      ? "border-electric-indigo/60"
                      : planState === "completed"
                      ? "border-success/45"
                      : "border-electric-cyan/35"
                  }`}
                >
                  {/* Plan Card Header */}
                  <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-border-subtle">
                    <div className="flex flex-col gap-1.5">
                      <span className="font-label text-label-sm uppercase tracking-wider text-electric-cyan">
                        AI-Generated Workflow Plan
                      </span>
                      <h2 className="font-headline text-headline-md text-text-primary">
                        {aiPlan.title}
                      </h2>
                    </div>

                    <div className="shrink-0">
                      {planState === "ready" && (
                        <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-active-nav border border-electric-cyan/40 text-neon-cyan shadow-[0_0_24px_rgba(34,211,238,0.14)] font-label text-label-sm">
                          <span className="w-2 h-2 rounded-full bg-electric-cyan" aria-hidden="true" />
                          Plan Ready
                        </span>
                      )}
                      {planState === "running" && (
                        <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-active-nav border border-electric-indigo/60 text-neon-cyan shadow-[0_0_24px_rgba(99,102,241,0.20)] font-label text-label-sm">
                          <span
                            className="w-2 h-2 rounded-full bg-neon-cyan animate-pulse"
                            aria-hidden="true"
                          />
                          Running
                        </span>
                      )}
                      {planState === "completed" && (
                        <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-deep-navy border border-success/50 text-success font-label text-label-sm">
                          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                            check_circle
                          </span>
                          Completed
                        </span>
                      )}
                    </div>
                  </div>

                  {/* 4-Part Plan Specification Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="bg-deep-navy border border-border-subtle rounded-lg p-4 flex flex-col gap-1.5">
                      <div className="flex items-center gap-2">
                        <span className="material-symbols-outlined text-[16px] text-electric-cyan" aria-hidden="true">
                          psychology
                        </span>
                        <span className="font-label text-label-sm uppercase tracking-wider text-electric-cyan">
                          Understanding your request
                        </span>
                      </div>
                      <p className="font-body text-body-md text-text-secondary">
                        {aiPlan.understanding}
                      </p>
                    </div>

                    <div className="bg-deep-navy border border-border-subtle rounded-lg p-4 flex flex-col gap-1.5">
                      <div className="flex items-center gap-2">
                        <span className="material-symbols-outlined text-[16px] text-electric-cyan" aria-hidden="true">
                          upload_file
                        </span>
                        <span className="font-label text-label-sm uppercase tracking-wider text-electric-cyan">
                          Required input files
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 mt-0.5">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-card-navy border border-border-subtle font-mono text-mono-sm text-text-primary">
                          <span className="material-symbols-outlined text-[14px] text-electric-cyan" aria-hidden="true">
                            table_chart
                          </span>
                          {csvFilename}
                        </span>
                        <span className="font-label text-label-sm text-text-secondary">
                          {aiPlan.requiredInputs}
                        </span>
                      </div>
                    </div>

                    <div className="bg-deep-navy border border-border-subtle rounded-lg p-4 flex flex-col gap-1.5">
                      <div className="flex items-center gap-2">
                        <span className="material-symbols-outlined text-[16px] text-electric-cyan" aria-hidden="true">
                          output
                        </span>
                        <span className="font-label text-label-sm uppercase tracking-wider text-electric-cyan">
                          Expected outputs
                        </span>
                      </div>
                      <p className="font-body text-body-md text-text-secondary">
                        {aiPlan.expectedOutputs}
                      </p>
                    </div>

                    <div className="bg-deep-navy border border-border-subtle rounded-lg p-4 flex flex-col gap-1.5">
                      <div className="flex items-center gap-2">
                        <span className="material-symbols-outlined text-[16px] text-electric-cyan" aria-hidden="true">
                          schedule
                        </span>
                        <span className="font-label text-label-sm uppercase tracking-wider text-electric-cyan">
                          Estimated processing time
                        </span>
                      </div>
                      <p className="font-body text-body-md text-text-secondary tabular-nums">
                        {aiPlan.estimatedTime}
                      </p>
                    </div>
                  </div>

                  {/* Running Progress Panel */}
                  {planState === "running" && (
                    <div className="bg-deep-navy border border-electric-cyan/40 rounded-lg p-4 flex flex-col gap-3">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span
                            className="material-symbols-outlined text-[18px] text-electric-cyan animate-spin"
                            aria-hidden="true"
                          >
                            progress_activity
                          </span>
                          <span className="font-label text-label-md text-text-primary">
                            {runningLabel}
                          </span>
                        </div>
                        <span className="font-mono text-mono-sm text-neon-cyan tabular-nums">
                          {runningPercent}%
                        </span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-card-navy border border-border-subtle overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-electric-indigo to-electric-cyan transition-all duration-300"
                          style={{ width: `${runningPercent}%` }}
                        />
                      </div>
                    </div>
                  )}

                  {/* Completed Results Summary */}
                  {planState === "completed" && (
                    <div className="bg-deep-navy border border-success/40 rounded-lg p-5 flex flex-col gap-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="material-symbols-outlined text-[20px] text-success" aria-hidden="true">
                            task_alt
                          </span>
                          <span className="font-title text-title-md text-text-primary">
                            Results Summary
                          </span>
                        </div>
                        <span className="font-mono text-mono-sm text-success tabular-nums">
                          {rowDisplayCount} rows · 2.3s
                        </span>
                      </div>
                      <p className="font-body text-body-md text-text-secondary">
                        Successfully processed{" "}
                        <span className="text-text-primary font-medium">{csvFilename}</span>:
                        removed 19 duplicate entries, flagged 7 records missing email addresses, and
                        generated 18 personalized reminder drafts.
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                        <div className="px-3 py-2.5 rounded-md bg-card-navy border border-border-subtle flex items-center justify-between">
                          <span className="font-label text-label-sm text-text-secondary">
                            Duplicates Removed
                          </span>
                          <span className="font-mono text-mono-sm text-success tabular-nums">19</span>
                        </div>
                        <div className="px-3 py-2.5 rounded-md bg-card-navy border border-border-subtle flex items-center justify-between">
                          <span className="font-label text-label-sm text-text-secondary">
                            Missing Emails
                          </span>
                          <span className="font-mono text-mono-sm text-warning tabular-nums">7</span>
                        </div>
                        <div className="px-3 py-2.5 rounded-md bg-card-navy border border-border-subtle flex items-center justify-between">
                          <span className="font-label text-label-sm text-text-secondary">
                            Drafts Created
                          </span>
                          <span className="font-mono text-mono-sm text-neon-cyan tabular-nums">
                            18
                          </span>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Proposed Workflow Steps Timeline */}
                  <div className="flex flex-col gap-3">
                    <div className="flex items-center justify-between">
                      <span className="font-label text-label-md text-text-primary">
                        Proposed workflow steps
                      </span>
                      <span className="font-mono text-mono-sm text-text-secondary tabular-nums">
                        {aiPlan.steps.length} steps
                      </span>
                    </div>

                    <ol className="flex flex-col">
                      {aiPlan.steps.map((step, index) => {
                        const stepNum = index + 1;
                        const isLast = index === aiPlan.steps.length - 1;
                        let stepStatusText = "Pending";
                        let nodeBorder = "border-electric-cyan/60";
                        let iconColor = "text-electric-cyan";
                        let lineColor = "bg-border-subtle";
                        let badgeClass = "border-border-subtle text-text-secondary";

                        if (planState === "running") {
                          if (stepNum < activeRunningStep) {
                            stepStatusText = "Completed";
                            nodeBorder = "border-success/70";
                            iconColor = "text-success";
                            lineColor = "bg-success/50";
                            badgeClass = "border-success/40 text-success";
                          } else if (stepNum === activeRunningStep) {
                            stepStatusText = "Running";
                            nodeBorder = "border-neon-cyan shadow-[0_0_24px_rgba(34,211,238,0.22)]";
                            iconColor = "text-neon-cyan";
                            lineColor = "bg-electric-cyan/40";
                            badgeClass = "border-electric-cyan/50 text-neon-cyan";
                          } else {
                            stepStatusText = "Queued";
                            nodeBorder = "border-border-subtle";
                            iconColor = "text-text-secondary";
                          }
                        } else if (planState === "completed") {
                          stepStatusText = "Completed";
                          nodeBorder = "border-success/70";
                          iconColor = "text-success";
                          lineColor = "bg-success/50";
                          badgeClass = "border-success/40 text-success";
                        }

                        return (
                          <li key={stepNum} className="flex gap-4">
                            <div className="flex flex-col items-center">
                              <div
                                className={`w-9 h-9 rounded-full bg-deep-navy border flex items-center justify-center shrink-0 transition-colors ${nodeBorder}`}
                              >
                                <span
                                  className={`material-symbols-outlined text-[18px] transition-colors ${iconColor}`}
                                  aria-hidden="true"
                                >
                                  {step.icon || "bolt"}
                                </span>
                              </div>
                              {!isLast && (
                                <div
                                  className={`w-px flex-1 min-h-[24px] my-1 transition-colors ${lineColor}`}
                                />
                              )}
                            </div>
                            <div
                              className={`flex-1 ${
                                isLast ? "" : "pb-5"
                              } flex flex-wrap items-start justify-between gap-2 pt-1`}
                            >
                              <div className="flex flex-col gap-0.5">
                                <div className="flex items-center gap-2">
                                  <span className="font-mono text-mono-sm text-electric-cyan">
                                    {String(stepNum).padStart(2, "0")}
                                  </span>
                                  <span className="font-label text-label-lg text-text-primary">
                                    {step.title}
                                  </span>
                                </div>
                                <p className="font-body text-body-md text-text-secondary">
                                  {step.description}
                                </p>
                              </div>
                              <span
                                className={`px-2.5 py-1 rounded-full bg-deep-navy border font-label text-label-sm transition-colors ${badgeClass}`}
                              >
                                {stepStatusText}
                              </span>
                            </div>
                          </li>
                        );
                      })}
                    </ol>
                  </div>

                  {/* Action Rows (Mutually Exclusive) */}
                  {planState === "ready" && (
                    <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-border-subtle">
                      <button
                        type="button"
                        onClick={handleApproveExecute}
                        className="inline-flex items-center gap-2 px-4 py-2.5 rounded bg-gradient-to-r from-hero-indigo to-electric-indigo text-text-primary hover:shadow-[0_0_24px_rgba(99,102,241,0.35)] transition-all font-label text-label-md"
                      >
                        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                          play_arrow
                        </span>
                        Approve &amp; Execute
                      </button>
                      <button
                        type="button"
                        onClick={() => loadPlanIntoBuilder(aiPlan)}
                        className="inline-flex items-center gap-2 px-4 py-2.5 rounded bg-elevated-navy border border-border-subtle text-text-primary hover:border-electric-cyan transition-colors font-label text-label-md"
                      >
                        <span className="material-symbols-outlined text-[18px] text-text-secondary" aria-hidden="true">
                          tune
                        </span>
                        Edit Workflow
                      </button>
                      <button
                        type="button"
                        onClick={() => savePlanAsAutomation(aiPlan)}
                        className="inline-flex items-center gap-2 px-4 py-2.5 rounded bg-elevated-navy border border-border-subtle text-text-primary hover:border-electric-indigo transition-colors font-label text-label-md"
                      >
                        <span className="material-symbols-outlined text-[18px] text-text-secondary" aria-hidden="true">
                          bookmark_add
                        </span>
                        Save as Automation
                      </button>
                      <button
                        type="button"
                        disabled={isGenerating}
                        onClick={() => void generatePlanWithGemini(lastUserMessage)}
                        className="inline-flex items-center gap-2 px-3 py-2.5 rounded bg-transparent text-text-secondary hover:bg-elevated-navy hover:text-text-primary transition-colors ml-auto font-label text-label-md disabled:opacity-50"
                      >
                        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                          refresh
                        </span>
                        Regenerate Plan
                      </button>
                    </div>
                  )}

                  {planState === "running" && (
                    <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-border-subtle">
                      <div className="inline-flex items-center gap-2 px-4 py-2.5 rounded bg-deep-navy border border-electric-cyan/40 text-neon-cyan font-label text-label-md">
                        <span className="material-symbols-outlined text-[18px] animate-spin" aria-hidden="true">
                          sync
                        </span>
                        Executing Workflow...
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          clearRunTimers();
                          setPlanState("ready");
                          showToast("Execution cancelled. Plan returned to ready state.");
                        }}
                        className="inline-flex items-center gap-2 px-4 py-2.5 rounded bg-elevated-navy border border-border-subtle text-text-primary hover:border-error transition-colors font-label text-label-md"
                      >
                        <span className="material-symbols-outlined text-[18px] text-error" aria-hidden="true">
                          stop_circle
                        </span>
                        Cancel Execution
                      </button>
                    </div>
                  )}

                  {planState === "completed" && (
                    <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-border-subtle">
                      <button
                        type="button"
                        onClick={handleDownloadResults}
                        className="inline-flex items-center gap-2 px-4 py-2.5 rounded bg-gradient-to-r from-hero-indigo to-electric-indigo text-text-primary hover:shadow-[0_0_24px_rgba(99,102,241,0.35)] transition-all font-label text-label-md"
                      >
                        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                          download
                        </span>
                        Download Results
                      </button>
                      <button
                        type="button"
                        onClick={() => navigate("execution-history")}
                        className="inline-flex items-center gap-2 px-4 py-2.5 rounded bg-elevated-navy border border-border-subtle text-text-primary hover:border-success transition-colors font-label text-label-md"
                      >
                        <span className="material-symbols-outlined text-[18px] text-success" aria-hidden="true">
                          history
                        </span>
                        View Execution
                      </button>
                      <button
                        type="button"
                        onClick={() => savePlanAsAutomation(aiPlan)}
                        className="inline-flex items-center gap-2 px-4 py-2.5 rounded bg-elevated-navy border border-border-subtle text-text-primary hover:border-electric-indigo transition-colors font-label text-label-md"
                      >
                        <span className="material-symbols-outlined text-[18px] text-text-secondary" aria-hidden="true">
                          bookmark_add
                        </span>
                        Save as Automation
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setPlanState("ready");
                          showToast("Workflow reset to Plan Ready.");
                        }}
                        className="inline-flex items-center gap-2 px-3 py-2.5 rounded bg-transparent text-text-secondary hover:bg-elevated-navy hover:text-text-primary transition-colors ml-auto font-label text-label-md"
                      >
                        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                          replay
                        </span>
                        Reset Plan
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </section>
        )}

        {/* Enhanced Bottom Prompt Composer */}
        <section
          aria-label="Prompt composer"
          className="bg-card-navy border border-border-subtle rounded-xl p-4 sm:p-5 flex flex-col gap-3.5 shadow-[0_0_24px_rgba(11,16,32,0.45)]"
        >
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-label text-label-sm text-text-secondary mr-1">Examples:</span>
            {[
              {
                label: "Remove CSV duplicates",
                prompt: "Clean my spreadsheet, remove duplicate rows, and flag missing emails.",
              },
              {
                label: "Draft bulk reminders",
                prompt: "Generate personalized reminder messages from my customer follow-up list.",
              },
              {
                label: "Weekly ops report",
                prompt: "Summarize weekly workflow execution metrics and highlight failed runs.",
              },
            ].map((ex) => (
              <button
                key={ex.label}
                type="button"
                onClick={() => setChatInput(ex.prompt)}
                className="px-2.5 py-1 rounded-full bg-deep-navy border border-border-subtle font-label text-label-sm text-text-secondary hover:border-electric-cyan hover:text-text-primary transition-colors"
              >
                {ex.label}
              </button>
            ))}
          </div>

          <form onSubmit={handleFormSubmit} className="flex flex-col gap-3">
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,.tsv,.txt"
              className="hidden"
              onChange={handleFileAttach}
            />

            {attachmentVisible && (
              <div className="inline-flex items-center justify-between gap-3 self-start px-3 py-1.5 rounded-md bg-deep-navy border border-electric-cyan/35">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-[16px] text-electric-cyan" aria-hidden="true">
                    description
                  </span>
                  <span className="font-mono text-mono-sm text-text-primary">{csvFilename}</span>
                  <span className="font-label text-label-sm text-text-secondary tabular-nums">
                    {rowDisplayCount} rows · {csvSizeLabel}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setAttachmentVisible(false);
                    showToast("Removed attachment from prompt.");
                  }}
                  aria-label="Remove attachment"
                  className="inline-flex items-center justify-center w-5 h-5 rounded text-text-secondary hover:bg-elevated-navy hover:text-text-primary transition-colors"
                >
                  <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                    close
                  </span>
                </button>
              </div>
            )}

            <label htmlFor="chat-input" className="sr-only">
              Describe a task you want to automate
            </label>
            <textarea
              id="chat-input"
              rows={3}
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="Describe a task you want to automate, or paste instructions for LoopLess AI..."
              className="w-full rounded-lg bg-deep-navy border border-border-subtle p-3.5 text-body-md text-text-primary placeholder:text-text-secondary focus:border-electric-cyan focus:ring-1 focus:ring-neon-cyan focus:outline-none resize-none leading-relaxed"
            />

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-deep-navy border border-border-subtle font-label text-label-sm text-text-secondary hover:bg-elevated-navy hover:text-text-primary hover:border-electric-cyan transition-colors"
                >
                  <span className="material-symbols-outlined text-[16px] text-electric-cyan" aria-hidden="true">
                    attach_file
                  </span>
                  <span>Attach File</span>
                </button>
                <button
                  type="button"
                  onClick={() => setChatInput("")}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-transparent font-label text-label-sm text-text-secondary hover:bg-elevated-navy hover:text-text-primary transition-colors"
                >
                  Clear
                </button>
              </div>

              <div className="flex items-center gap-3.5">
                <div className="hidden sm:inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-deep-navy border border-border-subtle">
                  <span className="w-2 h-2 rounded-full bg-electric-cyan" aria-hidden="true" />
                  <span className="font-label text-label-sm text-text-secondary">
                    AI Assistant Ready
                  </span>
                </div>
                <button
                  type="submit"
                  disabled={isGenerating}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-electric-cyan text-accent-foreground hover:bg-neon-cyan hover:shadow-[0_0_24px_rgba(34,211,238,0.28)] transition-all font-label text-label-md font-semibold disabled:opacity-60"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    {isGenerating ? "progress_activity" : "send"}
                  </span>
                  <span>{isGenerating ? "Planning..." : "Send"}</span>
                </button>
              </div>
            </div>
          </form>
        </section>
      </main>
    </div>
  );
};
