import React, { useMemo, useState } from "react";
import { useWorkspace } from "../context/WorkspaceContext";
import type { AutomationItem, AutomationStatus } from "../types/loopless";

type FilterOption = "all" | AutomationStatus;
type SortOption = "recent" | "executed" | "name" | "runs";

export const MyAutomationsView: React.FC = () => {
  const {
    navigate,
    setSidebarOpen,
    showToast,
    automations,
    totalAutomationCount,
    runAutomationByName,
    setWorkflowTitle,
    createAutomation,
    updateAutomation,
    duplicateAutomation,
    deleteAutomation,
  } = useWorkspace();

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<FilterOption>("all");
  const [sortBy, setSortBy] = useState<SortOption>("recent");
  const [selectedAuto, setSelectedAuto] = useState<AutomationItem | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingAuto, setEditingAuto] = useState<AutomationItem | null>(null);
  const [editorTitle, setEditorTitle] = useState("");
  const [editorDescription, setEditorDescription] = useState("");
  const [editorCategory, setEditorCategory] = useState<AutomationItem["category"]>("Data");

  const filteredAutomations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = automations.filter((a) => {
      const statusOk = statusFilter === "all" || a.status === statusFilter;
      const queryOk =
        !q ||
        a.title.toLowerCase().includes(q) ||
        a.description.toLowerCase().includes(q) ||
        a.category.toLowerCase().includes(q);
      return statusOk && queryOk;
    });

    const sorted = [...list];
    if (sortBy === "name") {
      sorted.sort((a, b) => a.title.localeCompare(b.title));
    } else if (sortBy === "runs") {
      sorted.sort((a, b) => b.runs - a.runs);
    } else if (sortBy === "executed") {
      sorted.sort((a, b) => b.runs - a.runs);
    }
    return sorted;
  }, [automations, searchQuery, statusFilter, sortBy]);

  const userAutomations = automations.filter((item) => item.owner === "user");
  const activeCount = userAutomations.filter((a) => a.status === "active").length;
  const draftCount = userAutomations.filter((a) => a.status === "draft").length;
  const completedCount = userAutomations.filter((a) => a.status === "completed").length;

  const openNewAutomation = () => {
    setEditingAuto(null);
    setEditorTitle("");
    setEditorDescription("");
    setEditorCategory("Data");
    setEditorOpen(true);
  };

  const openAutomationEditor = (automation: AutomationItem) => {
    setEditingAuto(automation);
    setEditorTitle(automation.title);
    setEditorDescription(automation.description);
    setEditorCategory(automation.category);
    setEditorOpen(true);
  };

  const handleEditorSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (editingAuto) {
      updateAutomation(editingAuto.id, {
        title: editorTitle,
        description: editorDescription,
        category: editorCategory,
      });
    } else {
      createAutomation(editorTitle, editorDescription, editorCategory);
    }
    setEditorOpen(false);
  };

  const statusPill = (status: AutomationStatus) => {
    const map: Record<
      AutomationStatus,
      { label: string; textClass: string; dotClass: string }
    > = {
      active: { label: "Active", textClass: "text-success", dotClass: "bg-success" },
      completed: { label: "Completed", textClass: "text-success", dotClass: "bg-success" },
      paused: { label: "Paused", textClass: "text-warning", dotClass: "bg-warning" },
      draft: { label: "Draft", textClass: "text-text-secondary", dotClass: "bg-text-secondary" },
      failed: { label: "Failed", textClass: "text-error", dotClass: "bg-error" },
    };
    const cfg = map[status];
    return (
      <span
        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-deep-navy border border-border-subtle font-label text-label-sm ${cfg.textClass}`}
      >
        <span className={`w-1.5 h-1.5 rounded-full ${cfg.dotClass}`} aria-hidden="true" />
        {cfg.label}
      </span>
    );
  };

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
            <h1 className="font-headline text-headline-md text-text-primary truncate">
              My Automations
            </h1>
            <p className="hidden md:block font-label text-label-sm text-text-secondary truncate">
              Manage, organize and reuse your workflows.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={openNewAutomation}
          className="inline-flex items-center gap-2 px-4 py-2 rounded bg-gradient-to-r from-hero-indigo to-electric-indigo text-text-primary hover:shadow-[0_0_24px_rgba(99,102,241,0.35)] transition-all font-label text-label-md whitespace-nowrap shrink-0"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            add
          </span>
          New Automation
        </button>
      </header>

      <main className="flex-1 p-5 sm:p-7 lg:p-8 flex flex-col gap-6 max-w-[1440px] w-full mx-auto">
        {/* Summary Cards */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-4 items-stretch">
          <article className="bg-card-navy border border-border-subtle rounded-lg p-5 flex flex-col gap-1">
            <span className="font-label text-label-md text-text-secondary">Your Workflows</span>
            <span className="font-headline text-headline-lg text-text-primary tabular-nums">
              {totalAutomationCount}
            </span>
          </article>
          <article className="bg-card-navy border border-border-subtle rounded-lg p-5 flex flex-col gap-1">
            <span className="font-label text-label-md text-text-secondary">Active Workflows</span>
            <span className="font-headline text-headline-lg text-electric-cyan tabular-nums">
              {activeCount}
            </span>
          </article>
          <article className="bg-card-navy border border-border-subtle rounded-lg p-5 flex flex-col gap-1">
            <span className="font-label text-label-md text-text-secondary">Draft Workflows</span>
            <span className="font-headline text-headline-lg text-warning tabular-nums">
              {draftCount}
            </span>
          </article>
          <article className="bg-card-navy border border-border-subtle rounded-lg p-5 flex flex-col gap-1">
            <span className="font-label text-label-md text-text-secondary">
              Completed Workflows
            </span>
            <span className="font-headline text-headline-lg text-success tabular-nums">
              {completedCount}
            </span>
          </article>
        </section>

        {/* Search & Filter Bar */}
        <section className="bg-card-navy border border-border-subtle rounded-lg p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 flex-1">
            <div className="relative flex-1 max-w-sm">
              <span
                className="material-symbols-outlined text-[18px] text-text-secondary absolute left-3 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              >
                search
              </span>
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search automations..."
                className="w-full h-10 pl-9 pr-3 rounded bg-deep-navy border border-border-subtle text-body-md text-text-primary placeholder:text-text-secondary focus:border-electric-cyan focus:outline-none focus-visible:ring-2 focus-visible:ring-neon-cyan"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Status filter">
              {(["all", "active", "draft", "paused", "completed", "failed"] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setStatusFilter(f)}
                  className={`px-3 py-1.5 rounded-full font-label text-label-sm border transition-colors ${
                    statusFilter === f
                      ? "bg-active-nav border-electric-indigo/40 text-neon-cyan"
                      : "bg-deep-navy border-border-subtle text-text-secondary hover:text-text-primary"
                  }`}
                >
                  {f.charAt(0).toUpperCase() + f.slice(1)}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <label htmlFor="sort-select" className="sr-only">
              Sort automations
            </label>
            <select
              id="sort-select"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="h-10 px-3 rounded bg-deep-navy border border-border-subtle font-label text-label-md text-text-primary focus:border-electric-cyan focus:outline-none focus-visible:ring-2 focus-visible:ring-neon-cyan"
            >
              <option value="recent">Recently created</option>
              <option value="executed">Recently executed</option>
              <option value="name">Name</option>
              <option value="runs">Most frequently used</option>
            </select>
          </div>
        </section>

        {/* Automation Cards Grid */}
        {filteredAutomations.length > 0 ? (
          <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 items-stretch">
            {filteredAutomations.map((auto) => (
              <article
                key={auto.id}
                className="h-full bg-card-navy border border-border-subtle rounded-lg p-5 flex flex-col justify-between gap-4 hover:border-electric-cyan transition-colors"
              >
                <div className="flex flex-col gap-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div className="w-9 h-9 rounded-md bg-deep-navy border border-border-subtle flex items-center justify-center">
                        <span
                          className={`material-symbols-outlined text-[19px] ${auto.iconColorClass}`}
                          aria-hidden="true"
                        >
                          {auto.icon}
                        </span>
                      </div>
                      <span className="px-2 py-0.5 rounded-full bg-deep-navy border border-border-subtle font-label text-label-sm text-text-secondary">
                        {auto.category}
                      </span>
                    </div>
                    {statusPill(auto.status)}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="font-title text-title-md text-text-primary">{auto.title}</h2>
                      {auto.owner === "system" && (
                        <span className="px-2 py-0.5 rounded-full bg-elevated-navy border border-border-subtle font-label text-label-sm text-text-secondary">
                          Example
                        </span>
                      )}
                    </div>
                    <p className="font-body text-body-md text-text-secondary mt-1">
                      {auto.description}
                    </p>
                  </div>
                </div>

                <div className="flex flex-col gap-3 pt-3 border-t border-border-subtle">
                  <div className="flex items-center justify-between font-mono text-mono-sm text-text-secondary tabular-nums">
                    <span>{auto.createdAt}</span>
                    <span>{auto.lastRun}</span>
                    <span>{auto.runs} runs</span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedAuto(auto)}
                      className="px-3 py-1.5 rounded bg-elevated-navy border border-border-subtle font-label text-label-md text-text-primary hover:border-electric-cyan"
                    >
                      Open
                    </button>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => duplicateAutomation(auto.id)}
                        aria-label={`Duplicate ${auto.title}`}
                        className="px-2.5 py-1.5 rounded bg-deep-navy border border-border-subtle font-label text-label-sm text-text-secondary hover:text-text-primary"
                      >
                        Duplicate
                      </button>
                      {auto.owner === "user" && (
                        <>
                          <button
                            type="button"
                            onClick={() => updateAutomation(auto.id, {
                              status: auto.status === "paused" ? "active" : "paused",
                            })}
                            className="px-2.5 py-1.5 rounded bg-deep-navy border border-border-subtle font-label text-label-sm text-text-secondary hover:text-text-primary"
                          >
                            {auto.status === "paused" ? "Resume" : "Pause"}
                          </button>
                          <button
                            type="button"
                            onClick={() => openAutomationEditor(auto)}
                            className="px-2.5 py-1.5 rounded bg-deep-navy border border-border-subtle font-label text-label-sm text-text-secondary hover:text-text-primary"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (window.confirm(`Permanently delete "${auto.title}"?`)) {
                                deleteAutomation(auto.id);
                              }
                            }}
                            className="px-2.5 py-1.5 rounded bg-deep-navy border border-border-subtle font-label text-label-sm text-error hover:border-error"
                          >
                            Delete
                          </button>
                        </>
                      )}
                      {auto.status === "draft" ? (
                        <button
                          type="button"
                          onClick={() => {
                            setWorkflowTitle(auto.title);
                            navigate("workflow-builder");
                          }}
                          className="px-2.5 py-1.5 rounded bg-gradient-to-r from-hero-indigo to-electric-indigo font-label text-label-sm text-text-primary"
                        >
                          Finish Setup
                        </button>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              runAutomationByName(auto.title, auto.prompt);
                              showToast(`Workflow "${auto.title}" execution completed.`);
                            }}
                            className="px-2.5 py-1.5 rounded bg-gradient-to-r from-hero-indigo to-electric-indigo font-label text-label-sm text-text-primary"
                          >
                            {auto.status === "paused"
                              ? "Resume"
                              : auto.status === "failed"
                              ? "Retry"
                              : "Run"}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setWorkflowTitle(auto.title);
                              navigate("workflow-builder");
                            }}
                            className="px-2.5 py-1.5 rounded bg-deep-navy border border-border-subtle font-label text-label-sm text-text-secondary hover:text-text-primary"
                          >
                            Edit
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </section>
        ) : (
          <section className="bg-card-navy border border-border-subtle rounded-lg p-10 text-center flex flex-col items-center gap-3">
            <span className="material-symbols-outlined text-[32px] text-text-secondary" aria-hidden="true">
              account_tree
            </span>
            <p className="font-title text-title-md text-text-primary">
              No automations match your filter.
            </p>
            <button
              type="button"
              onClick={() => {
                setStatusFilter("all");
                setSearchQuery("");
              }}
              className="px-4 py-2 rounded bg-gradient-to-r from-hero-indigo to-electric-indigo font-label text-label-md text-text-primary"
            >
              Reset Filters
            </button>
          </section>
        )}
      </main>

      {/* Workflow Detail Modal */}
      {selectedAuto && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-midnight/80"
          onClick={() => setSelectedAuto(null)}
        >
          <div
            className="w-full max-w-xl bg-elevated-navy border border-border-subtle rounded-lg p-6 flex flex-col gap-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-title text-title-md text-text-primary">{selectedAuto.title}</h3>
              <button
                type="button"
                onClick={() => setSelectedAuto(null)}
                aria-label="Close modal"
                className="w-8 h-8 rounded flex items-center justify-center text-text-secondary hover:bg-card-navy hover:text-text-primary"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  close
                </span>
              </button>
            </div>
            <p className="font-body text-body-md text-text-secondary">
              {selectedAuto.stepsCount} structured steps · Required input: CSV upload ·{" "}
              {selectedAuto.runs} total runs · {selectedAuto.lastRun}.
            </p>
            <div className="flex flex-wrap justify-end gap-2 pt-2 border-t border-border-subtle">
              <button
                type="button"
                onClick={() => {
                  runAutomationByName(selectedAuto.title, selectedAuto.prompt);
                  setSelectedAuto(null);
                  showToast(`Workflow "${selectedAuto.title}" execution started.`);
                }}
                className="px-4 py-2 rounded bg-gradient-to-r from-hero-indigo to-electric-indigo font-label text-label-md text-text-primary"
              >
                Run Automation
              </button>
              <button
                type="button"
                onClick={() => {
                  setWorkflowTitle(selectedAuto.title);
                  setSelectedAuto(null);
                  navigate("workflow-builder");
                }}
                className="px-4 py-2 rounded bg-card-navy border border-border-subtle font-label text-label-md text-text-primary"
              >
                Edit Workflow
              </button>
            </div>
          </div>
        </div>
      )}
      {editorOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="automation-editor-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-midnight/80"
          onClick={() => setEditorOpen(false)}
        >
          <form
            onSubmit={handleEditorSubmit}
            className="w-full max-w-lg bg-elevated-navy border border-border-subtle rounded-lg p-6 flex flex-col gap-4 shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <h2 id="automation-editor-title" className="font-title text-title-md text-text-primary">
              {editingAuto ? "Edit Automation" : "Create Automation"}
            </h2>
            <label className="flex flex-col gap-1.5 font-label text-label-md text-text-secondary">
              Name
              <input
                autoFocus
                required
                maxLength={80}
                value={editorTitle}
                onChange={(event) => setEditorTitle(event.target.value)}
                className="h-10 px-3 rounded bg-deep-navy border border-border-subtle text-body-md text-text-primary focus:border-electric-cyan focus:outline-none"
              />
            </label>
            <label className="flex flex-col gap-1.5 font-label text-label-md text-text-secondary">
              Description
              <textarea
                required
                maxLength={500}
                rows={3}
                value={editorDescription}
                onChange={(event) => setEditorDescription(event.target.value)}
                className="p-3 rounded bg-deep-navy border border-border-subtle text-body-md text-text-primary focus:border-electric-cyan focus:outline-none"
              />
            </label>
            <label className="flex flex-col gap-1.5 font-label text-label-md text-text-secondary">
              Category
              <select
                value={editorCategory}
                onChange={(event) => setEditorCategory(event.target.value as AutomationItem["category"])}
                className="h-10 px-3 rounded bg-deep-navy border border-border-subtle text-body-md text-text-primary focus:border-electric-cyan focus:outline-none"
              >
                <option value="Data">Data</option>
                <option value="Comms">Comms</option>
                <option value="Reporting">Reporting</option>
                <option value="Files">Files</option>
              </select>
            </label>
            <div className="flex justify-end gap-2 pt-2 border-t border-border-subtle">
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                className="px-4 py-2 rounded bg-deep-navy border border-border-subtle font-label text-label-md text-text-secondary"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded bg-gradient-to-r from-hero-indigo to-electric-indigo font-label text-label-md text-text-primary"
              >
                Save
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
