import React, { useMemo, useState } from "react";
import { useWorkspace } from "../context/WorkspaceContext";
import type { AppRoute } from "../types/loopless";

const ROUTE_ITEMS: { route: AppRoute; label: string; subtitle: string; icon: string }[] = [
  { route: "dashboard", label: "Dashboard", subtitle: "Command Center", icon: "space_dashboard" },
  { route: "ai-assistant", label: "AI Assistant", subtitle: "Natural Language Builder", icon: "auto_awesome" },
  { route: "my-automations", label: "My Automations", subtitle: "Manage & reuse workflows", icon: "account_tree" },
  { route: "templates", label: "Templates", subtitle: "Ready-made automations", icon: "layers" },
  { route: "workflow-builder", label: "Workflow Builder", subtitle: "Visual node pipeline", icon: "hub" },
  { route: "data-cleaner", label: "Data Cleaner", subtitle: "Spreadsheet normalization & diff", icon: "cleaning_services" },
  { route: "message-studio", label: "Message Studio", subtitle: "Personalized bulk messaging", icon: "forum" },
  { route: "execution-history", label: "Execution History", subtitle: "Audit logs & run inspection", icon: "history" },
  { route: "analytics", label: "Analytics", subtitle: "Reliability & time saved", icon: "monitoring" },
  { route: "settings", label: "Settings", subtitle: "Workspace & integrations", icon: "settings" },
  { route: "help-support", label: "Help & Support", subtitle: "Guides & FAQs", icon: "help" },
];

export const CommandSearchModal: React.FC = () => {
  const {
    searchModalOpen,
    setSearchModalOpen,
    navigate,
    automations,
    templates,
    loadTemplateToWorkspace,
    setWorkflowTitle,
  } = useWorkspace();
  const [query, setQuery] = useState("");

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const pages = ROUTE_ITEMS.filter(
      (r) =>
        !q ||
        r.label.toLowerCase().includes(q) ||
        r.subtitle.toLowerCase().includes(q)
    );
    const autos = automations.filter(
      (a) =>
        !q ||
        a.title.toLowerCase().includes(q) ||
        a.description.toLowerCase().includes(q)
    );
    const tpls = templates.filter(
      (t) =>
        !q ||
        t.title.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q)
    );
    return { pages: pages.slice(0, 5), autos: autos.slice(0, 4), tpls: tpls.slice(0, 3) };
  }, [query, automations, templates]);

  if (!searchModalOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Global workspace search"
      className="fixed inset-0 z-50 flex items-start justify-center pt-20 px-4 bg-midnight/80"
      onClick={() => setSearchModalOpen(false)}
    >
      <div
        className="w-full max-w-xl bg-elevated-navy border border-electric-cyan/40 rounded-lg shadow-2xl overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 py-3 border-b border-border-subtle bg-deep-navy">
          <span className="material-symbols-outlined text-[20px] text-electric-cyan" aria-hidden="true">
            search
          </span>
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search pages, automations, or templates..."
            className="flex-1 bg-transparent text-body-md text-text-primary placeholder:text-text-secondary focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setSearchModalOpen(false)}
            className="px-2 py-0.5 rounded bg-card-navy border border-border-subtle font-mono text-mono-sm text-text-secondary hover:text-text-primary"
          >
            ESC
          </button>
        </div>

        <div className="max-h-[380px] overflow-y-auto p-3 flex flex-col gap-4">
          {results.pages.length > 0 && (
            <div className="flex flex-col gap-1">
              <span className="px-2 font-label text-label-sm uppercase tracking-wider text-text-secondary">
                Workspace Views
              </span>
              {results.pages.map((p) => (
                <button
                  key={p.route}
                  type="button"
                  onClick={() => {
                    navigate(p.route);
                    setSearchModalOpen(false);
                    setQuery("");
                  }}
                  className="flex items-center justify-between px-3 py-2 rounded hover:bg-card-navy text-left transition-colors"
                >
                  <span className="flex items-center gap-3">
                    <span className="material-symbols-outlined text-[18px] text-electric-cyan" aria-hidden="true">
                      {p.icon}
                    </span>
                    <span className="font-label text-label-md text-text-primary">{p.label}</span>
                  </span>
                  <span className="font-label text-label-sm text-text-secondary">{p.subtitle}</span>
                </button>
              ))}
            </div>
          )}

          {results.autos.length > 0 && (
            <div className="flex flex-col gap-1">
              <span className="px-2 font-label text-label-sm uppercase tracking-wider text-text-secondary">
                Automations
              </span>
              {results.autos.map((a) => (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => {
                    setWorkflowTitle(a.title);
                    navigate("workflow-builder");
                    setSearchModalOpen(false);
                    setQuery("");
                  }}
                  className="flex items-center justify-between px-3 py-2 rounded hover:bg-card-navy text-left transition-colors"
                >
                  <span className="flex items-center gap-3">
                    <span className={`material-symbols-outlined text-[18px] ${a.iconColorClass}`} aria-hidden="true">
                      {a.icon}
                    </span>
                    <span className="font-label text-label-md text-text-primary">{a.title}</span>
                  </span>
                  <span className="font-mono text-mono-sm text-text-secondary">{a.runs} runs</span>
                </button>
              ))}
            </div>
          )}

          {results.tpls.length > 0 && (
            <div className="flex flex-col gap-1">
              <span className="px-2 font-label text-label-sm uppercase tracking-wider text-text-secondary">
                Templates
              </span>
              {results.tpls.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    loadTemplateToWorkspace(t);
                    setSearchModalOpen(false);
                    setQuery("");
                  }}
                  className="flex items-center justify-between px-3 py-2 rounded hover:bg-card-navy text-left transition-colors"
                >
                  <span className="flex items-center gap-3">
                    <span className={`material-symbols-outlined text-[18px] ${t.iconColorClass}`} aria-hidden="true">
                      {t.icon}
                    </span>
                    <span className="font-label text-label-md text-text-primary">{t.title}</span>
                  </span>
                  <span className="font-label text-label-sm text-electric-cyan">{t.category}</span>
                </button>
              ))}
            </div>
          )}

          {results.pages.length === 0 && results.autos.length === 0 && results.tpls.length === 0 && (
            <p className="py-8 text-center font-body text-body-md text-text-secondary">
              No matching views, automations, or templates found.
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
