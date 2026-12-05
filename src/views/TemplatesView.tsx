import React, { useMemo, useState } from "react";
import { useWorkspace } from "../context/WorkspaceContext";
import type { TemplateItem } from "../types/loopless";

const CATEGORIES = [
  "all",
  "Data Management",
  "Productivity",
  "Communication",
  "Reporting",
  "File Management",
  "Education",
] as const;

export const TemplatesView: React.FC = () => {
  const {
    navigate,
    setSidebarOpen,
    templates,
    loadTemplateToWorkspace,
    createTemplate,
    updateTemplate,
    duplicateTemplate,
    deleteTemplate,
  } = useWorkspace();

  const [selectedCat, setSelectedCat] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [previewTemplate, setPreviewTemplate] = useState<TemplateItem | null>(null);
  const [ownershipFilter, setOwnershipFilter] = useState<"all" | "mine" | "favorites">("all");
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<TemplateItem | null>(null);
  const [editorTitle, setEditorTitle] = useState("");
  const [editorDescription, setEditorDescription] = useState("");
  const [editorCategory, setEditorCategory] = useState<TemplateItem["category"]>("Productivity");
  const [editorSteps, setEditorSteps] = useState("");

  const filteredTemplates = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return templates.filter((t) => {
      const catOk = selectedCat === "all" || t.category === selectedCat;
      const ownerOk =
        ownershipFilter === "all" ||
        (ownershipFilter === "mine" && t.owner === "user") ||
        (ownershipFilter === "favorites" && t.favorite);
      const queryOk =
        !q ||
        t.title.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q);
      return catOk && ownerOk && queryOk;
    });
  }, [templates, selectedCat, searchQuery, ownershipFilter]);

  const openNewTemplate = () => {
    setEditingTemplate(null);
    setEditorTitle("");
    setEditorDescription("");
    setEditorCategory("Productivity");
    setEditorSteps("Manual Start\nConfigure workflow\nReview outputs");
    setEditorOpen(true);
  };

  const openTemplateEditor = (template: TemplateItem) => {
    setEditingTemplate(template);
    setEditorTitle(template.title);
    setEditorDescription(template.description);
    setEditorCategory(template.category);
    setEditorSteps(template.diagramSteps.join("\n"));
    setEditorOpen(true);
  };

  const handleEditorSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const diagramSteps = editorSteps.split("\n").map((step) => step.trim()).filter(Boolean);
    if (diagramSteps.length === 0) return;
    if (editingTemplate) {
      updateTemplate(editingTemplate.id, {
        title: editorTitle,
        description: editorDescription,
        category: editorCategory,
        diagramSteps,
      });
    } else {
      createTemplate(editorTitle, editorDescription, editorCategory, diagramSteps);
    }
    setEditorOpen(false);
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
              Automation Templates
            </h1>
            <p className="hidden md:block font-label text-label-sm text-text-secondary truncate">
              Start automating with ready-made workflows.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <div className="relative w-36 sm:w-64">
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
              placeholder="Search templates..."
              className="w-full h-10 pl-9 pr-3 rounded bg-deep-navy border border-border-subtle text-body-md text-text-primary placeholder:text-text-secondary focus:border-electric-cyan focus:outline-none focus-visible:ring-2 focus-visible:ring-neon-cyan"
            />
          </div>
          <button
            type="button"
            onClick={openNewTemplate}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded bg-gradient-to-r from-hero-indigo to-electric-indigo font-label text-label-md text-text-primary whitespace-nowrap"
          >
            <span aria-hidden="true">+</span>
            <span className="hidden sm:inline">New Template</span>
            <span className="sm:hidden">New</span>
          </button>
        </div>
      </header>

      <main className="flex-1 p-5 sm:p-7 lg:p-8 flex flex-col gap-6 max-w-[1440px] w-full mx-auto">
        {/* Category Filters */}
        <div className="flex flex-wrap gap-2" role="group" aria-label="Template ownership filter">
          {(["all", "mine", "favorites"] as const).map((filter) => (
            <button
              key={filter}
              type="button"
              onClick={() => setOwnershipFilter(filter)}
              className={`px-3 py-1.5 rounded-full font-label text-label-sm border ${
                ownershipFilter === filter
                  ? "bg-active-nav border-electric-indigo/40 text-neon-cyan"
                  : "bg-card-navy border-border-subtle text-text-secondary"
              }`}
            >
              {filter === "all" ? "All" : filter === "mine" ? "My Templates" : "Favorites"}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Template categories">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCat(cat)}
              className={`px-3.5 py-1.5 rounded-full font-label text-label-sm border transition-colors ${
                selectedCat === cat
                  ? "bg-active-nav border-electric-indigo/40 text-neon-cyan"
                  : "bg-card-navy border-border-subtle text-text-secondary hover:text-text-primary"
              }`}
            >
              {cat === "all" ? "All Templates" : cat}
            </button>
          ))}
        </div>

        {/* Featured Template Banner */}
        <section className="rounded-lg border border-electric-indigo/40 bg-gradient-to-r from-active-nav to-hero-indigo p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex flex-col gap-1">
            <span className="font-label text-label-sm uppercase tracking-wider text-neon-cyan">
              Featured Collection
            </span>
            <h2 className="font-headline text-headline-md text-text-primary">
              Automate your repetitive work.
            </h2>
            <p className="font-body text-body-md text-text-secondary">
              Choose a workflow and customize it for your needs.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate("workflow-builder")}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded bg-electric-cyan text-accent-foreground font-label text-label-md hover:bg-neon-cyan transition-colors shrink-0"
          >
            Open Blank Builder
          </button>
        </section>

        {/* 3-Column Template Grid */}
        {filteredTemplates.length > 0 ? (
          <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 items-stretch">
            {filteredTemplates.map((tpl) => (
              <article
                key={tpl.id}
                className="h-full bg-card-navy border border-border-subtle rounded-lg p-5 flex flex-col justify-between gap-4 hover:border-electric-cyan transition-colors"
              >
                <div className="flex flex-col gap-2.5">
                  <div className="flex items-center justify-between">
                    <span
                      className={`material-symbols-outlined text-[22px] ${tpl.iconColorClass}`}
                      aria-hidden="true"
                    >
                      {tpl.icon}
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full bg-deep-navy border border-border-subtle font-label text-label-sm ${tpl.categoryColorClass}`}
                    >
                      {tpl.category}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-title text-title-md text-text-primary">{tpl.title}</h3>
                    <span className="px-2 py-0.5 rounded-full bg-deep-navy border border-border-subtle font-label text-label-sm text-text-secondary">
                      {tpl.owner === "user" ? "My template" : "System"}
                    </span>
                  </div>
                  <p className="font-body text-body-md text-text-secondary">{tpl.description}</p>
                </div>
                <div className="flex flex-col gap-3 pt-3 border-t border-border-subtle">
                  <div className="flex items-center justify-between font-mono text-mono-sm text-text-secondary">
                    <span>{tpl.difficulty}</span>
                    <span>{tpl.setupTime}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => duplicateTemplate(tpl.id)}
                      aria-label={`Duplicate ${tpl.title}`}
                      className="px-2.5 py-2 rounded bg-deep-navy border border-border-subtle font-label text-label-sm text-text-secondary"
                    >
                      Duplicate
                    </button>
                    {tpl.owner === "user" && (
                      <>
                        <button
                          type="button"
                          onClick={() => updateTemplate(tpl.id, { favorite: !tpl.favorite })}
                          aria-label={`${tpl.favorite ? "Remove" : "Add"} ${tpl.title} ${tpl.favorite ? "from" : "to"} favorites`}
                          className="px-2.5 py-2 rounded bg-deep-navy border border-border-subtle font-label text-label-sm text-warning"
                        >
                          {tpl.favorite ? "★" : "☆"}
                        </button>
                        <button
                          type="button"
                          onClick={() => openTemplateEditor(tpl)}
                          className="px-2.5 py-2 rounded bg-deep-navy border border-border-subtle font-label text-label-sm text-text-secondary"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (window.confirm(`Permanently delete "${tpl.title}"?`)) {
                              deleteTemplate(tpl.id);
                            }
                          }}
                          className="px-2.5 py-2 rounded bg-deep-navy border border-border-subtle font-label text-label-sm text-error"
                        >
                          Delete
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => setPreviewTemplate(tpl)}
                      className="flex-1 px-3 py-2 rounded bg-elevated-navy border border-border-subtle font-label text-label-md text-text-primary hover:border-electric-cyan"
                    >
                      Preview
                    </button>
                    <button
                      type="button"
                      onClick={() => loadTemplateToWorkspace(tpl)}
                      className="flex-1 text-center px-3 py-2 rounded bg-gradient-to-r from-hero-indigo to-electric-indigo font-label text-label-md text-text-primary"
                    >
                      Use Template
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </section>
        ) : (
          <section className="bg-card-navy border border-border-subtle rounded-lg p-10 text-center flex flex-col items-center gap-3">
            <span className="material-symbols-outlined text-[32px] text-text-secondary" aria-hidden="true">
              layers
            </span>
            <p className="font-title text-title-md text-text-primary">
              No templates found for this category.
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedCat("all");
                setSearchQuery("");
              }}
              className="px-4 py-2 rounded bg-elevated-navy border border-border-subtle font-label text-label-md text-text-primary hover:border-electric-cyan"
            >
              Show All Templates
            </button>
          </section>
        )}
      </main>

      {/* Template Preview Modal */}
      {previewTemplate && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-midnight/80"
          onClick={() => setPreviewTemplate(null)}
        >
          <div
            className="w-full max-w-lg bg-elevated-navy border border-border-subtle rounded-lg p-6 flex flex-col gap-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-title text-title-md text-text-primary">
                {previewTemplate.title}
              </h3>
              <button
                type="button"
                onClick={() => setPreviewTemplate(null)}
                aria-label="Close modal"
                className="w-8 h-8 rounded flex items-center justify-center text-text-secondary hover:bg-card-navy hover:text-text-primary"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  close
                </span>
              </button>
            </div>
            <p className="font-body text-body-md text-text-secondary">
              {previewTemplate.description}
            </p>
            <div className="bg-deep-navy border border-border-subtle rounded-md p-4 flex flex-col gap-2">
              <span className="font-label text-label-sm text-electric-cyan uppercase tracking-wider">
                Workflow Diagram
              </span>
              <p className="font-body text-body-md text-text-secondary">
                {previewTemplate.diagramSteps.map((s, idx) => `${idx + 1}. ${s}`).join(" → ")}
              </p>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  const t = previewTemplate;
                  setPreviewTemplate(null);
                  loadTemplateToWorkspace(t);
                }}
                className="px-4 py-2 rounded bg-gradient-to-r from-hero-indigo to-electric-indigo font-label text-label-md text-text-primary"
              >
                Use Template
              </button>
            </div>
          </div>
        </div>
      )}
      {editorOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="template-editor-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-midnight/80"
          onClick={() => setEditorOpen(false)}
        >
          <form
            onSubmit={handleEditorSubmit}
            onClick={(event) => event.stopPropagation()}
            className="w-full max-w-lg bg-elevated-navy border border-border-subtle rounded-lg p-6 flex flex-col gap-4 shadow-2xl"
          >
            <h2 id="template-editor-title" className="font-title text-title-md text-text-primary">
              {editingTemplate ? "Edit Template" : "Create Template"}
            </h2>
            <label className="flex flex-col gap-1.5 font-label text-label-md text-text-secondary">
              Name
              <input
                autoFocus
                required
                maxLength={80}
                value={editorTitle}
                onChange={(event) => setEditorTitle(event.target.value)}
                className="h-10 px-3 rounded bg-deep-navy border border-border-subtle text-body-md text-text-primary"
              />
            </label>
            <label className="flex flex-col gap-1.5 font-label text-label-md text-text-secondary">
              Description
              <textarea
                required
                maxLength={500}
                rows={2}
                value={editorDescription}
                onChange={(event) => setEditorDescription(event.target.value)}
                className="p-3 rounded bg-deep-navy border border-border-subtle text-body-md text-text-primary"
              />
            </label>
            <label className="flex flex-col gap-1.5 font-label text-label-md text-text-secondary">
              Category
              <select
                value={editorCategory}
                onChange={(event) => setEditorCategory(event.target.value as TemplateItem["category"])}
                className="h-10 px-3 rounded bg-deep-navy border border-border-subtle text-body-md text-text-primary"
              >
                {CATEGORIES.filter((category) => category !== "all").map((category) => (
                  <option key={category} value={category}>{category}</option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1.5 font-label text-label-md text-text-secondary">
              Workflow steps (one per line)
              <textarea
                required
                rows={4}
                value={editorSteps}
                onChange={(event) => setEditorSteps(event.target.value)}
                className="p-3 rounded bg-deep-navy border border-border-subtle text-body-md text-text-primary"
              />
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
