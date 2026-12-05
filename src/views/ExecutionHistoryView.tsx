import React, { useState } from "react";
import { useWorkspace } from "../context/WorkspaceContext";
import type { ExecutionRecord } from "../types/loopless";

export const ExecutionHistoryView: React.FC = () => {
  const {
    setSidebarOpen,
    navigate,
    showToast,
    executions,
    setWorkflowTitle,
    runAutomationByName,
  } = useWorkspace();

  const [inspected, setInspected] = useState<ExecutionRecord | null>(null);

  const totalRuns = 124 + executions.length;
  const completedRuns =
    120 + executions.filter((e) => e.status === "Completed").length;
  const failedRuns = 3 + executions.filter((e) => e.status === "Failed").length;

  const avgDuration = (() => {
    const secs = executions
      .map((e) => parseFloat(e.duration))
      .filter((n) => !Number.isNaN(n));
    if (secs.length === 0) return "1.8s";
    const avg = secs.reduce((a, b) => a + b, 0) / secs.length;
    return `${avg.toFixed(1)}s`;
  })();

  const statusColor = (status: ExecutionRecord["status"]) => {
    if (status === "Completed") return "text-success";
    if (status === "Running") return "text-electric-cyan";
    if (status === "Failed") return "text-error";
    return "text-warning";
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
              Execution History
            </h1>
            <p className="hidden md:block font-label text-label-sm text-text-secondary truncate">
              Track every workflow execution.
            </p>
          </div>
        </div>
      </header>

      <main className="flex-1 p-5 sm:p-7 lg:p-8 flex flex-col gap-6 max-w-[1440px] w-full mx-auto">
        {/* Top Metrics */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-4 items-stretch">
          <article className="bg-card-navy border border-border-subtle rounded-lg p-5 flex flex-col gap-1">
            <span className="font-label text-label-md text-text-secondary">
              Total Executions
            </span>
            <span className="font-headline text-headline-lg text-text-primary tabular-nums">
              {totalRuns}
            </span>
          </article>
          <article className="bg-card-navy border border-border-subtle rounded-lg p-5 flex flex-col gap-1">
            <span className="font-label text-label-md text-text-secondary">Successful</span>
            <span className="font-headline text-headline-lg text-success tabular-nums">
              {completedRuns}
            </span>
          </article>
          <article className="bg-card-navy border border-border-subtle rounded-lg p-5 flex flex-col gap-1">
            <span className="font-label text-label-md text-text-secondary">Failed</span>
            <span className="font-headline text-headline-lg text-error tabular-nums">
              {failedRuns}
            </span>
          </article>
          <article className="bg-card-navy border border-border-subtle rounded-lg p-5 flex flex-col gap-1">
            <span className="font-label text-label-md text-text-secondary">
              Average Duration
            </span>
            <span className="font-headline text-headline-lg text-electric-cyan tabular-nums">
              {avgDuration}
            </span>
          </article>
        </section>

        {/* Execution Table */}
        <section className="bg-card-navy border border-border-subtle rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-deep-navy border-b border-border-subtle">
                <tr>
                  <th className="px-4 py-3 font-label text-label-md text-text-secondary">
                    Automation Name
                  </th>
                  <th className="px-4 py-3 font-label text-label-md text-text-secondary">
                    Execution ID
                  </th>
                  <th className="px-4 py-3 font-label text-label-md text-text-secondary">
                    Date &amp; Time
                  </th>
                  <th className="px-4 py-3 font-label text-label-md text-text-secondary text-right">
                    Duration
                  </th>
                  <th className="px-4 py-3 font-label text-label-md text-text-secondary">
                    Status
                  </th>
                  <th className="px-4 py-3 font-label text-label-md text-text-secondary text-right">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle font-body text-body-md">
                {executions.map((exec) => (
                  <tr key={exec.id} className="hover:bg-elevated-navy transition-colors">
                    <td className="px-4 py-3.5 text-text-primary">{exec.automationName}</td>
                    <td className="px-4 py-3.5 font-mono text-mono-sm text-text-secondary">
                      {exec.id}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-mono-sm text-text-secondary tabular-nums">
                      {exec.dateTime}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-mono-sm text-text-secondary text-right tabular-nums">
                      {exec.duration}
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-deep-navy border border-border-subtle font-label text-label-sm ${statusColor(
                          exec.status
                        )}`}
                      >
                        {exec.status}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => setInspected(exec)}
                        className="font-label text-label-md text-electric-cyan hover:text-neon-cyan"
                      >
                        Inspect
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </main>

      {/* Execution Detail Drawer */}
      {inspected && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="drawer-title"
          className="fixed inset-0 z-50 flex justify-end bg-midnight/80"
          onClick={() => setInspected(null)}
        >
          <div
            className="w-full max-w-md bg-elevated-navy border-l border-border-subtle h-full p-6 flex flex-col justify-between"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex flex-col gap-4 overflow-y-auto">
              <div className="flex items-center justify-between">
                <h3 id="drawer-title" className="font-title text-title-md text-text-primary">
                  Execution {inspected.id}
                </h3>
                <button
                  type="button"
                  onClick={() => setInspected(null)}
                  aria-label="Close drawer"
                  className="w-8 h-8 rounded flex items-center justify-center text-text-secondary hover:bg-card-navy hover:text-text-primary"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    close
                  </span>
                </button>
              </div>
              <div className="bg-deep-navy border border-border-subtle rounded-md p-4 flex flex-col gap-2">
                <span className="font-label text-label-sm text-electric-cyan uppercase">
                  Original Prompt
                </span>
                <p className="font-body text-body-md text-text-secondary">
                  {inspected.originalPrompt}
                </p>
              </div>
              <div className="flex flex-col gap-2">
                <span className="font-label text-label-md text-text-primary">Step Logs</span>
                <div className="bg-deep-navy border border-border-subtle rounded-md p-3 font-mono text-mono-sm text-text-secondary flex flex-col gap-1">
                  {inspected.stepLogs.map((log, i) => (
                    <span
                      key={i}
                      className={
                        log.status === "error"
                          ? "text-error"
                          : log.status === "warning"
                          ? "text-warning"
                          : "text-success"
                      }
                    >
                      {log.label}
                    </span>
                  ))}
                </div>
              </div>
            </div>
            <div className="flex gap-2 pt-4">
              <button
                type="button"
                onClick={() => {
                  setWorkflowTitle(inspected.automationName);
                  setInspected(null);
                  navigate("workflow-builder");
                }}
                className="flex-1 text-center py-2.5 rounded bg-card-navy border border-border-subtle font-label text-label-md text-text-primary hover:border-electric-cyan transition-colors"
              >
                View Workflow
              </button>
              <button
                type="button"
                onClick={() => {
                  const next = runAutomationByName(
                    inspected.automationName,
                    inspected.originalPrompt
                  );
                  setInspected(null);
                  showToast(`Re-ran "${inspected.automationName}" (${next.id}).`);
                }}
                className="flex-1 py-2.5 rounded bg-gradient-to-r from-hero-indigo to-electric-indigo font-label text-label-md text-text-primary hover:shadow-[0_0_24px_rgba(99,102,241,0.35)]"
              >
                Run Again
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
