import React, { useMemo, useState } from "react";
import { useWorkspace } from "../context/WorkspaceContext";
import { INITIAL_GENERATED_MESSAGES } from "../data/initialData";
import type { GeneratedMessageItem } from "../types/loopless";
import { downloadTextFile } from "../utils/csvEngine";

const DEFAULT_SUBJECT =
  "Action Required: Complete your {{event_name}} registration by {{deadline}}";

const DEFAULT_BODY = `Hi {{name}},

This is a friendly reminder to complete your Fall Orientation registration form before {{deadline}}. Completing this step ensures your schedule and campus access are finalized on time.

Best regards,
Academic Operations`;

export const MessageStudioView: React.FC = () => {
  const {
    setSidebarOpen,
    showToast,
    csvFilename,
    rawCsvRows,
    isSampleDataset,
    runAutomationByName,
  } = useWorkspace();

  const [messageType, setMessageType] = useState("Registration Reminder");
  const [tone, setTone] = useState("Professional");
  const [prompt, setPrompt] = useState(
    "Write a polite registration reminder for students who haven't completed their forms."
  );
  const [subjectTemplate, setSubjectTemplate] = useState(DEFAULT_SUBJECT);
  const [bodyTemplate, setBodyTemplate] = useState(DEFAULT_BODY);
  const [templateVariables, setTemplateVariables] = useState<string[]>([
    "{{name}}",
    "{{deadline}}",
    "{{event_name}}",
  ]);
  const [loadingTemplate, setLoadingTemplate] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [bulkGeneratedCount, setBulkGeneratedCount] = useState<number>(18);
  const [selectedMessage, setSelectedMessage] = useState<GeneratedMessageItem | null>(null);

  const generatedMessages = useMemo<GeneratedMessageItem[]>(() => {
    const renderBody = (name: string, deadline: string, eventName: string) =>
      bodyTemplate
        .replace(/\{\{name\}\}/gi, name)
        .replace(/\{\{deadline\}\}/gi, deadline)
        .replace(/\{\{event_name\}\}/gi, eventName);

    if (isSampleDataset) {
      return INITIAL_GENERATED_MESSAGES.map((item) => {
        if (item.status === "Skipped") return item;
        const full = renderBody(item.recipient, item.deadline, item.eventName);
        return {
          ...item,
          fullMessage: full,
          messagePreview: `${full.replace(/\s+/g, " ").slice(0, 74)}...`,
        };
      });
    }

    const seen = new Set<string>();
    return rawCsvRows
      .filter((r) => r.fullName.trim() || r.email.trim())
      .filter((r) => {
        const key = `${r.studentId.trim()}|${r.fullName.trim()}`.toLowerCase();
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      })
      .map((r, idx) => {
        const name = r.fullName.trim() || `Student ${idx + 1}`;
        const email = r.email.trim();
        const eventName = r.program.trim() || "Fall Orientation";
        const deadline = "Dec 12";
        if (!email) {
          return {
            id: `msg-csv-${idx}`,
            recipient: name,
            email: "—",
            deadline,
            eventName,
            messagePreview: "Skipped due to missing email address",
            fullMessage: "Skipped due to missing email address.",
            status: "Skipped" as const,
          };
        }
        const full = renderBody(name, deadline, eventName);
        return {
          id: `msg-csv-${idx}`,
          recipient: name,
          email,
          deadline,
          eventName,
          messagePreview: `${full.replace(/\s+/g, " ").slice(0, 74)}...`,
          fullMessage: full,
          status: "Ready" as const,
        };
      });
  }, [bodyTemplate, isSampleDataset, rawCsvRows]);

  const readyCount = isSampleDataset
    ? Math.max(0, bulkGeneratedCount - 1)
    : generatedMessages.filter((m) => m.status === "Ready").length;
  const skippedCount = isSampleDataset
    ? 1
    : generatedMessages.filter((m) => m.status === "Skipped").length;
  const totalDisplayCount = isSampleDataset ? bulkGeneratedCount : generatedMessages.length;

  const handleGenerateTemplate = async () => {
    const trimmed = prompt.trim();
    if (!trimmed) {
      showToast("Describe the message template you want to generate.");
      return;
    }
    setLoadingTemplate(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/ai/message-template", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messageType, tone, prompt: trimmed }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to generate message template.");
      }
      if (data.subject) setSubjectTemplate(data.subject);
      if (data.body) setBodyTemplate(data.body);
      if (Array.isArray(data.variables) && data.variables.length > 0) {
        setTemplateVariables(data.variables);
      }
      showToast("Updated AI message template.");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to generate template.";
      setErrorMsg(msg);
      showToast(msg);
    } finally {
      setLoadingTemplate(false);
    }
  };

  const handleGenerateBulk = () => {
    const count = isSampleDataset ? 18 : generatedMessages.length;
    setBulkGeneratedCount(count);
    runAutomationByName("Bulk Reminder Generator", prompt);
    showToast(`Generated ${readyCount} personalized message drafts.`);
  };

  const handleExportMessagesCsv = () => {
    const header = "recipient,email,status,subject,message";
    const rows = generatedMessages.map((m) => {
      const subj = subjectTemplate
        .replace(/\{\{name\}\}/gi, m.recipient)
        .replace(/\{\{deadline\}\}/gi, m.deadline)
        .replace(/\{\{event_name\}\}/gi, m.eventName);
      return [m.recipient, m.email, m.status, subj, m.fullMessage]
        .map((c) => `"${String(c).replace(/"/g, '""')}"`)
        .join(",");
    });
    downloadTextFile(
      "loopless_generated_messages.csv",
      [header, ...rows].join("\n"),
      "text/csv;charset=utf-8"
    );
    showToast("Exported messages CSV.");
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
              Message Studio
            </h1>
            <p className="hidden md:block font-label text-label-sm text-text-secondary truncate">
              Create personalized messages at scale.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleExportMessagesCsv}
            className="px-3.5 py-2 rounded bg-elevated-navy border border-border-subtle font-label text-label-md text-text-primary hover:border-electric-cyan transition-colors"
          >
            Export CSV
          </button>
          <button
            type="button"
            onClick={handleGenerateBulk}
            className="px-4 py-2 rounded bg-gradient-to-r from-hero-indigo to-electric-indigo font-label text-label-md text-text-primary hover:shadow-[0_0_24px_rgba(99,102,241,0.35)] transition-all"
          >
            Generate Messages
          </button>
        </div>
      </header>

      <main className="flex-1 p-5 sm:p-7 lg:p-8 flex flex-col gap-6 max-w-[1440px] w-full mx-auto">
        {/* Safety Notice */}
        <div className="bg-deep-navy border border-electric-cyan/40 rounded-lg px-4 py-3 flex items-center gap-3">
          <span
            className="material-symbols-outlined text-[20px] text-electric-cyan shrink-0"
            aria-hidden="true"
          >
            verified_user
          </span>
          <p className="font-body text-body-md text-text-secondary">
            LoopLess generates messages. Sending messages requires an explicitly connected email
            service and user approval.
          </p>
        </div>

        {/* Two-Column Config + Preview */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <section className="lg:col-span-5 bg-card-navy border border-border-subtle rounded-lg p-5 flex flex-col gap-4">
            <h2 className="font-title text-title-md text-text-primary">Message Configuration</h2>

            <div className="bg-deep-navy border border-border-subtle rounded-md p-3 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <span className="font-label text-label-md text-text-primary truncate block">
                  {csvFilename}
                </span>
                <p className="font-label text-label-sm text-text-secondary">
                  {totalDisplayCount} recipients · Columns: name, email, deadline
                </p>
              </div>
              <span className="font-label text-label-sm text-success shrink-0">Loaded</span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="msg-type" className="font-label text-label-md text-text-primary">
                  Message Type
                </label>
                <select
                  id="msg-type"
                  value={messageType}
                  onChange={(e) => setMessageType(e.target.value)}
                  className="h-10 px-3 rounded bg-deep-navy border border-border-subtle font-body text-body-md text-text-primary focus:border-electric-cyan focus:outline-none"
                >
                  <option>Registration Reminder</option>
                  <option>Email Reminder</option>
                  <option>Follow-up Message</option>
                  <option>Event Invitation</option>
                </select>
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="msg-tone" className="font-label text-label-md text-text-primary">
                  Tone
                </label>
                <select
                  id="msg-tone"
                  value={tone}
                  onChange={(e) => setTone(e.target.value)}
                  className="h-10 px-3 rounded bg-deep-navy border border-border-subtle font-body text-body-md text-text-primary focus:border-electric-cyan focus:outline-none"
                >
                  <option>Professional</option>
                  <option>Friendly</option>
                  <option>Formal</option>
                  <option>Casual</option>
                </select>
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="msg-prompt" className="font-label text-label-md text-text-primary">
                Prompt
              </label>
              <textarea
                id="msg-prompt"
                rows={3}
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Describe the message you want to generate..."
                className="w-full rounded bg-deep-navy border border-border-subtle p-3 text-body-md text-text-primary focus:border-electric-cyan focus:outline-none"
              />
            </div>

            {errorMsg && <p className="font-label text-label-sm text-error">{errorMsg}</p>}

            <button
              type="button"
              onClick={handleGenerateTemplate}
              disabled={loadingTemplate}
              className="w-full py-2.5 rounded bg-electric-cyan text-accent-foreground font-label text-label-md hover:bg-neon-cyan transition-colors disabled:opacity-60"
            >
              {loadingTemplate ? "Generating Template..." : "Generate Template"}
            </button>
          </section>

          <section className="lg:col-span-7 bg-card-navy border border-border-subtle rounded-lg p-5 flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-title text-title-md text-text-primary">Live Message Preview</h2>
              <span className="font-mono text-mono-sm text-text-secondary">
                {bodyTemplate.length} chars · Variables: {templateVariables.join(", ")}
              </span>
            </div>

            <div className="bg-deep-navy border border-border-subtle rounded-md p-4 flex flex-col gap-3">
              <div className="border-b border-border-subtle pb-2">
                <span className="font-label text-label-sm text-text-secondary">Subject:</span>
                <input
                  type="text"
                  value={subjectTemplate}
                  onChange={(e) => setSubjectTemplate(e.target.value)}
                  aria-label="Message subject template"
                  className="w-full mt-1 bg-transparent font-label text-label-lg text-text-primary focus:outline-none focus:ring-1 focus:ring-electric-cyan rounded px-1 -mx-1"
                />
              </div>
              <textarea
                rows={7}
                value={bodyTemplate}
                onChange={(e) => setBodyTemplate(e.target.value)}
                aria-label="Message body template"
                className="w-full bg-transparent font-body text-body-md text-text-secondary focus:text-text-primary focus:outline-none resize-y"
              />
            </div>
          </section>
        </div>

        {/* Bulk Result Table */}
        <section className="bg-card-navy border border-border-subtle rounded-lg overflow-hidden">
          <div className="px-4 py-3 bg-deep-navy border-b border-border-subtle flex flex-wrap items-center justify-between gap-2">
            <span className="font-title text-title-md text-text-primary">
              Generated Messages ({totalDisplayCount})
            </span>
            <span className="font-label text-label-sm text-success">
              {readyCount} generated · {skippedCount} skipped (missing email)
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-deep-navy border-b border-border-subtle">
                <tr>
                  <th className="px-4 py-3 font-label text-label-md text-text-secondary">
                    Recipient
                  </th>
                  <th className="px-4 py-3 font-label text-label-md text-text-secondary">
                    Email
                  </th>
                  <th className="px-4 py-3 font-label text-label-md text-text-secondary">
                    Generated Message
                  </th>
                  <th className="px-4 py-3 font-label text-label-md text-text-secondary">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle font-body text-body-md">
                {generatedMessages.map((msg) => (
                  <tr
                    key={msg.id}
                    onClick={() => setSelectedMessage(msg)}
                    className="hover:bg-elevated-navy cursor-pointer transition-colors"
                  >
                    <td className="px-4 py-3 text-text-primary">{msg.recipient}</td>
                    <td
                      className={`px-4 py-3 font-mono text-mono-sm ${
                        msg.status === "Skipped" ? "text-warning" : "text-text-secondary"
                      }`}
                    >
                      {msg.email}
                    </td>
                    <td className="px-4 py-3 text-text-secondary">{msg.messagePreview}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`px-2.5 py-1 rounded-full bg-deep-navy border border-border-subtle font-label text-label-sm ${
                          msg.status === "Ready" ? "text-success" : "text-warning"
                        }`}
                      >
                        {msg.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </main>

      {/* Message Draft Detail Modal */}
      {selectedMessage && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="msg-detail-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-midnight/80"
          onClick={() => setSelectedMessage(null)}
        >
          <div
            className="w-full max-w-lg bg-elevated-navy border border-border-subtle rounded-lg p-6 flex flex-col gap-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 id="msg-detail-title" className="font-title text-title-md text-text-primary">
                  Draft for {selectedMessage.recipient}
                </h3>
                <p className="font-mono text-mono-sm text-text-secondary mt-0.5">
                  {selectedMessage.email}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedMessage(null)}
                aria-label="Close draft modal"
                className="w-8 h-8 rounded flex items-center justify-center text-text-secondary hover:bg-card-navy hover:text-text-primary"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  close
                </span>
              </button>
            </div>
            <div className="bg-deep-navy border border-border-subtle rounded-md p-4 font-body text-body-md text-text-primary whitespace-pre-line">
              {selectedMessage.fullMessage}
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(selectedMessage.fullMessage);
                  showToast(`Copied draft for ${selectedMessage.recipient}.`);
                }}
                className="px-4 py-2 rounded bg-electric-cyan text-accent-foreground font-label text-label-md hover:bg-neon-cyan"
              >
                Copy Draft
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
