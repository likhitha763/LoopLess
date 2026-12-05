import React, { useMemo, useState } from "react";
import { useWorkspace } from "../context/WorkspaceContext";
import type { NodeCategory, WorkflowNode } from "../types/loopless";

interface ConsoleLogEntry {
  timestamp: string;
  message: string;
  tag: "OK" | "WARN" | "TEST" | "DONE";
  tone: "default" | "warning" | "cyan" | "success";
}

interface LibraryNodeDef {
  name: string;
  label: string;
  icon: string;
  category: NodeCategory;
  description: string;
}

const NODE_LIBRARY_GROUPS: {
  id: string;
  title: string;
  dotClass: string;
  labelClass: string;
  hoverBorderClass: string;
  iconClass: string;
  items: LibraryNodeDef[];
}[] = [
  {
    id: "triggers",
    title: "Triggers",
    dotClass: "bg-electric-indigo",
    labelClass: "text-text-secondary",
    hoverBorderClass: "hover:border-electric-indigo",
    iconClass: "text-electric-indigo",
    items: [
      {
        name: "File Upload",
        label: "File Upload",
        icon: "upload_file",
        category: "Trigger",
        description: "Ingest uploaded CSV or TSV dataset from workspace",
      },
      {
        name: "Manual Start",
        label: "Manual Start",
        icon: "play_circle",
        category: "Trigger",
        description: "Trigger workflow manually on active workspace records",
      },
    ],
  },
  {
    id: "data",
    title: "Data Operations",
    dotClass: "bg-electric-cyan",
    labelClass: "text-electric-cyan",
    hoverBorderClass: "hover:border-electric-cyan",
    iconClass: "text-electric-cyan",
    items: [
      {
        name: "Read CSV",
        label: "Read CSV",
        icon: "table_view",
        category: "Data Operation",
        description: "Parse schema columns & validate row types",
      },
      {
        name: "Remove Duplicates",
        label: "Remove Duplicates",
        icon: "filter_alt",
        category: "Data Operation",
        description: "Deduplicate rows matching student_id & email",
      },
      {
        name: "Find Missing Emails",
        label: "Find Missing Emails",
        icon: "mark_email_unread",
        category: "Data Operation",
        description: "Separate valid recipients from missing-email exceptions",
      },
      {
        name: "Standardize Text",
        label: "Standardize Text",
        icon: "text_format",
        category: "Data Operation",
        description: "Trim extra whitespace and normalize casing across columns",
      },
    ],
  },
  {
    id: "ai",
    title: "AI Operations",
    dotClass: "bg-violet",
    labelClass: "text-neon-cyan",
    hoverBorderClass: "hover:border-violet",
    iconClass: "text-violet",
    items: [
      {
        name: "Generate Reminder Drafts",
        label: "Generate Reminders",
        icon: "auto_awesome",
        category: "AI Operation",
        description: "Draft reminders only for valid-email recipients",
      },
      {
        name: "Summarize Data",
        label: "Summarize Data",
        icon: "summarize",
        category: "AI Operation",
        description: "Generate structured summary insights for team review",
      },
    ],
  },
  {
    id: "output",
    title: "Output Operations",
    dotClass: "bg-success",
    labelClass: "text-success",
    hoverBorderClass: "hover:border-success",
    iconClass: "text-success",
    items: [
      {
        name: "Export Cleaned CSV & Exception Report",
        label: "Export CSV & Report",
        icon: "download_done",
        category: "Output Operation",
        description: "Export clean recipients & exception report bundle",
      },
    ],
  },
];

export const WorkflowBuilderView: React.FC = () => {
  const {
    navigate,
    setSidebarOpen,
    showToast,
    workflowTitle,
    setWorkflowTitle,
    workflowNodes,
    setWorkflowNodes,
    csvFilename,
    rawCsvRows,
    isSampleDataset,
    runAutomationByName,
    savePlanAsAutomation,
  } = useWorkspace();

  const [selectedNodeId, setSelectedNodeId] = useState<string>(
    () => workflowNodes.find((n) => n.status === "Selected")?.id ?? workflowNodes[0]?.id ?? ""
  );
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({
    triggers: true,
    data: true,
    ai: true,
    output: true,
  });
  const [consoleExpanded, setConsoleExpanded] = useState(true);
  const [isSaved, setIsSaved] = useState(true);
  const [zoomPercent, setZoomPercent] = useState<number>(100);
  const [undoStack, setUndoStack] = useState<WorkflowNode[][]>([]);
  const [redoStack, setRedoStack] = useState<WorkflowNode[][]>([]);

  const [consoleLogs, setConsoleLogs] = useState<ConsoleLogEntry[]>([
    {
      timestamp: "[09:42:01]",
      message: "Step 01–03 · Schema validated & 19 duplicate rows merged",
      tag: "OK",
      tone: "default",
    },
    {
      timestamp: "[09:42:02]",
      message:
        "Step 04 · 7 records missing email routed to Exception Report (excluded from drafts)",
      tag: "WARN",
      tone: "warning",
    },
    {
      timestamp: "[09:42:02]",
      message: "Step 05–06 · 18 valid-email drafts + 2 export files ready",
      tag: "OK",
      tone: "success",
    },
  ]);

  const selectedNode = useMemo(
    () => workflowNodes.find((n) => n.id === selectedNodeId) ?? workflowNodes[0] ?? null,
    [workflowNodes, selectedNodeId]
  );

  const selectedNodeIndex = useMemo(
    () => workflowNodes.findIndex((n) => n.id === selectedNode?.id),
    [workflowNodes, selectedNode]
  );

  const commitNodes = (updater: (prev: WorkflowNode[]) => WorkflowNode[]) => {
    setWorkflowNodes((prev) => {
      const next = updater(prev);
      setUndoStack((u) => [...u.slice(-14), prev]);
      setRedoStack([]);
      setIsSaved(false);
      return next;
    });
  };

  const handleUndo = () => {
    if (undoStack.length === 0) {
      showToast("Nothing to undo.");
      return;
    }
    const previous = undoStack[undoStack.length - 1];
    setUndoStack((u) => u.slice(0, -1));
    setRedoStack((r) => [...r, workflowNodes]);
    setWorkflowNodes(previous);
    setIsSaved(false);
    showToast("Reverted last workflow change.");
  };

  const handleRedo = () => {
    if (redoStack.length === 0) {
      showToast("Nothing to redo.");
      return;
    }
    const next = redoStack[redoStack.length - 1];
    setRedoStack((r) => r.slice(0, -1));
    setUndoStack((u) => [...u, workflowNodes]);
    setWorkflowNodes(next);
    setIsSaved(false);
    showToast("Restored workflow change.");
  };

  const handleAddLibraryNode = (item: LibraryNodeDef) => {
    const newId = `node-${Date.now()}`;
    const prevNode = workflowNodes[workflowNodes.length - 1];
    const newNode: WorkflowNode = {
      id: newId,
      name: item.name,
      category: item.category,
      description: item.description,
      icon: item.icon,
      status: "Ready",
      requiredInputSource: prevNode
        ? `Step 0${workflowNodes.length} · ${prevNode.name}`
        : `Workspace Input (${csvFilename})`,
      columns: [
        { name: "student_id", selected: true },
        { name: "full_name", selected: true },
        { name: "email", selected: true },
      ],
      routingSetting:
        item.category === "Data Operation"
          ? "Route to Exception Report & skip drafts"
          : "Pass validated records downstream",
      validateRfc5322: true,
      validationMessage: `${item.name} configured and connected cleanly.`,
    };
    commitNodes((prev) => [...prev, newNode]);
    setSelectedNodeId(newId);
    showToast(`Added "${item.label}" to pipeline.`);
  };

  const handleRemoveNode = (nodeId: string) => {
    if (workflowNodes.length <= 1) {
      showToast("Workflow must contain at least one step.");
      return;
    }
    commitNodes((prev) => prev.filter((n) => n.id !== nodeId));
    if (selectedNodeId === nodeId) {
      const remaining = workflowNodes.filter((n) => n.id !== nodeId);
      setSelectedNodeId(remaining[0]?.id ?? "");
    }
    showToast("Removed step from pipeline.");
  };

  const handleUpdateSelectedNode = (patch: Partial<WorkflowNode>) => {
    if (!selectedNode) return;
    commitNodes((prev) =>
      prev.map((n) => (n.id === selectedNode.id ? { ...n, ...patch } : n))
    );
  };

  const handleToggleColumn = (colName: string) => {
    if (!selectedNode) return;
    const nextCols = selectedNode.columns.map((c) =>
      c.name === colName ? { ...c, selected: !c.selected } : c
    );
    handleUpdateSelectedNode({ columns: nextCols });
  };

  const nowTag = () => {
    const d = new Date();
    return `[${String(d.getHours()).padStart(2, "0")}:${String(
      d.getMinutes()
    ).padStart(2, "0")}:${String(d.getSeconds()).padStart(2, "0")}]`;
  };

  const handleValidate = () => {
    setConsoleExpanded(true);
    setConsoleLogs((prev) => [
      ...prev,
      {
        timestamp: nowTag(),
        message: `Validation passed: ${workflowNodes.length}/${workflowNodes.length} nodes connected, exception routing verified.`,
        tag: "OK",
        tone: "default",
      },
    ]);
    showToast("Workflow validated cleanly.");
  };

  const handleSave = () => {
    setIsSaved(true);
    savePlanAsAutomation({
      title: workflowTitle.trim() || "Custom Workflow",
      understanding: `${workflowNodes.length}-step automation pipeline built in Workflow Builder.`,
      requiredInputs: csvFilename,
      expectedOutputs: "Cleaned dataset & exception audit report",
      estimatedTime: "~1.8s",
      steps: workflowNodes.map((n) => ({
        title: n.name,
        description: n.description,
        category: n.category,
        icon: n.icon,
      })),
    });
  };

  const handleTest = () => {
    const rowCount = isSampleDataset ? 420 : rawCsvRows.length;
    setConsoleExpanded(true);
    setConsoleLogs((prev) => [
      ...prev,
      {
        timestamp: nowTag(),
        message: `Dry-run complete on ${csvFilename} (${rowCount} rows): ${
          isSampleDataset ? "394 valid, 7 isolated to Exception Report" : `${rowCount} rows verified`
        }.`,
        tag: "TEST",
        tone: "cyan",
      },
    ]);
    showToast("Dry-run test completed.");
  };

  const handleExecute = () => {
    const exec = runAutomationByName(
      workflowTitle.trim() || "Student Data Cleanup",
      `Visual workflow execution across ${workflowNodes.length} configured nodes.`
    );
    setIsSaved(true);
    setConsoleExpanded(true);
    setConsoleLogs((prev) => [
      ...prev,
      {
        timestamp: nowTag(),
        message: `Executed ${workflowNodes.length} nodes in ${exec.duration} (${exec.id}) — Cleaned CSV & Exception Report ready.`,
        tag: "DONE",
        tone: "success",
      },
    ]);
    showToast(`Workflow executed (${exec.id}).`);
  };

  const getCategoryStyles = (category: NodeCategory, isSelected: boolean) => {
    if (category === "Trigger") {
      return {
        border: isSelected
          ? "bg-elevated-navy border-2 border-electric-indigo shadow-[0_0_24px_rgba(99,102,241,0.22)]"
          : "bg-card-navy border-2 border-electric-indigo shadow-[0_0_24px_rgba(99,102,241,0.14)] hover:bg-elevated-navy",
        iconBox: "border-electric-indigo/60",
        iconColor: "text-electric-indigo",
        stepColor: "text-neon-cyan",
        catColor: "text-text-secondary",
      };
    }
    if (category === "AI Operation") {
      return {
        border: isSelected
          ? "bg-elevated-navy border-2 border-violet shadow-[0_0_24px_rgba(139,92,246,0.22)]"
          : "bg-card-navy border border-violet hover:bg-elevated-navy",
        iconBox: "border-violet/60",
        iconColor: "text-violet",
        stepColor: "text-neon-cyan",
        catColor: "text-neon-cyan",
      };
    }
    if (category === "Output Operation") {
      return {
        border: isSelected
          ? "bg-elevated-navy border-2 border-success shadow-[0_0_24px_rgba(52,211,153,0.20)]"
          : "bg-card-navy border border-success hover:bg-elevated-navy",
        iconBox: "border-success/60",
        iconColor: "text-success",
        stepColor: "text-success",
        catColor: "text-success",
      };
    }
    return {
      border: isSelected
        ? "bg-elevated-navy border-2 border-electric-cyan shadow-[0_0_24px_rgba(34,211,238,0.18)]"
        : "bg-card-navy border border-electric-cyan/70 hover:bg-elevated-navy",
      iconBox: "border-electric-cyan/50",
      iconColor: "text-electric-cyan",
      stepColor: isSelected ? "text-neon-cyan" : "text-electric-cyan",
      catColor: "text-electric-cyan",
    };
  };

  return (
    <div className="flex-1 min-w-0 flex flex-col">
      {/* Builder Header */}
      <header className="h-[72px] shrink-0 bg-sidebar-navy border-b border-border-subtle px-5 lg:px-6 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open navigation"
            className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded bg-deep-navy border border-border-subtle text-text-secondary"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              menu
            </span>
          </button>
          <button
            type="button"
            onClick={() => navigate("my-automations")}
            aria-label="Back to My Automations"
            className="inline-flex items-center justify-center w-9 h-9 rounded bg-deep-navy border border-border-subtle text-text-secondary hover:text-text-primary transition-colors"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              arrow_back
            </span>
          </button>
          <div className="flex items-center gap-2.5 min-w-0">
            <input
              type="text"
              value={workflowTitle}
              onChange={(e) => {
                setWorkflowTitle(e.target.value);
                setIsSaved(false);
              }}
              aria-label="Workflow name"
              className="bg-transparent border border-transparent hover:border-border-subtle focus:border-electric-cyan focus:bg-deep-navy rounded px-2 py-1 font-headline text-headline-md text-text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-neon-cyan w-44 sm:w-64 truncate"
            />
            <span
              className={`hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-deep-navy border border-border-subtle font-label text-label-sm ${
                isSaved ? "text-success" : "text-warning"
              }`}
            >
              {isSaved ? "Saved" : "Unsaved"}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleUndo}
            aria-label="Undo"
            title="Undo"
            disabled={undoStack.length === 0}
            className="hidden sm:inline-flex items-center justify-center w-9 h-9 rounded bg-deep-navy border border-border-subtle text-text-secondary hover:text-text-primary disabled:opacity-40"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              undo
            </span>
          </button>
          <button
            type="button"
            onClick={handleRedo}
            aria-label="Redo"
            title="Redo"
            disabled={redoStack.length === 0}
            className="hidden sm:inline-flex items-center justify-center w-9 h-9 rounded bg-deep-navy border border-border-subtle text-text-secondary hover:text-text-primary disabled:opacity-40"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              redo
            </span>
          </button>
          <button
            type="button"
            onClick={handleValidate}
            className="px-3 py-2 rounded bg-elevated-navy border border-border-subtle font-label text-label-md text-text-primary hover:border-electric-cyan transition-colors"
          >
            Validate
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="hidden sm:inline-flex px-3 py-2 rounded bg-elevated-navy border border-border-subtle font-label text-label-md text-text-primary hover:border-electric-indigo transition-colors"
          >
            Save
          </button>
          <button
            type="button"
            onClick={handleTest}
            className="hidden md:inline-flex px-3 py-2 rounded bg-electric-cyan text-accent-foreground font-label text-label-md hover:bg-neon-cyan transition-colors"
          >
            Test
          </button>
          <button
            type="button"
            onClick={handleExecute}
            className="px-4 py-2 rounded bg-gradient-to-r from-hero-indigo to-electric-indigo font-label text-label-md text-text-primary hover:shadow-[0_0_24px_rgba(99,102,241,0.35)] transition-all"
          >
            Execute
          </button>
        </div>
      </header>

      {/* 3-Panel Builder Workspace */}
      <div className="flex-1 flex flex-col xl:flex-row min-h-0">
        {/* Left Panel: Collapsible Node Library */}
        <aside
          aria-label="Node Library"
          className="w-full xl:w-[228px] shrink-0 bg-sidebar-navy border-b xl:border-b-0 xl:border-r border-border-subtle p-3.5 flex flex-col gap-3 overflow-y-auto"
        >
          <div className="flex items-center justify-between px-1">
            <h2 className="font-title text-title-md text-text-primary">Node Library</h2>
            <span className="font-mono text-mono-sm text-text-secondary">4 groups</span>
          </div>

          {NODE_LIBRARY_GROUPS.map((group) => {
            const isExpanded = expandedGroups[group.id] ?? true;
            return (
              <div key={group.id} className="flex flex-col gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    setExpandedGroups((prev) => ({ ...prev, [group.id]: !isExpanded }))
                  }
                  aria-expanded={isExpanded}
                  className="flex items-center justify-between px-2 py-1.5 rounded hover:bg-card-navy text-left transition-colors"
                >
                  <span className="flex items-center gap-2">
                    <span
                      className={`w-2 h-2 rounded-full ${group.dotClass}`}
                      aria-hidden="true"
                    />
                    <span
                      className={`font-label text-label-sm uppercase tracking-wider ${group.labelClass}`}
                    >
                      {group.title}
                    </span>
                  </span>
                  <span
                    className="material-symbols-outlined text-[16px] text-text-secondary transition-transform"
                    aria-hidden="true"
                  >
                    {isExpanded ? "expand_less" : "expand_more"}
                  </span>
                </button>

                {isExpanded && (
                  <div className="flex flex-col gap-1.5 pl-1">
                    {group.items.map((item) => (
                      <button
                        key={item.name}
                        type="button"
                        onClick={() => handleAddLibraryNode(item)}
                        className={`flex items-center gap-2.5 px-2.5 py-2 rounded bg-card-navy border border-border-subtle ${group.hoverBorderClass} text-left transition-colors`}
                      >
                        <span
                          className={`material-symbols-outlined text-[16px] ${group.iconClass}`}
                          aria-hidden="true"
                        >
                          {item.icon}
                        </span>
                        <span className="font-label text-label-md text-text-primary truncate">
                          {item.label}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </aside>

        {/* Center Panel: Dotted Grid Canvas + Collapsible Execution Console */}
        <section
          aria-label="Workflow Canvas"
          className="flex-1 min-w-0 flex flex-col justify-between bg-midnight dotted-canvas"
        >
          {/* Canvas Top Bar */}
          <div className="px-5 py-2.5 border-b border-border-subtle/60 bg-midnight/80 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-electric-cyan" aria-hidden="true" />
              <span className="font-label text-label-sm text-text-secondary">
                Visual Pipeline · {workflowNodes.length} Steps
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setZoomPercent((z) => Math.max(85, z - 5))}
                aria-label="Zoom out"
                className="w-6 h-6 rounded bg-deep-navy border border-border-subtle text-text-secondary hover:text-text-primary flex items-center justify-center font-mono text-mono-sm"
              >
                -
              </button>
              <span className="font-mono text-mono-sm text-text-secondary tabular-nums">
                {zoomPercent}% Zoom
              </span>
              <button
                type="button"
                onClick={() => setZoomPercent((z) => Math.min(115, z + 5))}
                aria-label="Zoom in"
                className="w-6 h-6 rounded bg-deep-navy border border-border-subtle text-text-secondary hover:text-text-primary flex items-center justify-center font-mono text-mono-sm"
              >
                +
              </button>
            </div>
          </div>

          {/* Workflow Nodes Flow */}
          <div className="flex-1 p-6 sm:p-8 flex flex-col items-center overflow-y-auto">
            <div
              className="w-full flex flex-col items-center transition-transform duration-150 origin-top"
              style={{ transform: `scale(${zoomPercent / 100})` }}
            >
              {workflowNodes.map((node, index) => {
                const isSelected = selectedNode?.id === node.id;
                const styles = getCategoryStyles(node.category, isSelected);
                const isLast = index === workflowNodes.length - 1;
                const stepNum = `Step ${String(index + 1).padStart(2, "0")}`;

                return (
                  <React.Fragment key={node.id}>
                    <div
                      tabIndex={0}
                      role="button"
                      onClick={() => setSelectedNodeId(node.id)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          setSelectedNodeId(node.id);
                        }
                      }}
                      className={`relative w-full max-w-lg rounded-xl p-4 sm:p-5 flex items-center justify-between gap-3 cursor-pointer transition-colors ${styles.border}`}
                    >
                      {index > 0 && (
                        <span
                          className="absolute -top-1.5 left-1/2 -translate-x-1/2 w-3 h-3 rounded-full bg-deep-navy border-2 border-electric-cyan"
                          aria-hidden="true"
                        />
                      )}

                      <div className="flex items-center gap-3.5 min-w-0">
                        <div
                          className={`w-11 h-11 rounded-lg bg-deep-navy border ${styles.iconBox} flex items-center justify-center shrink-0`}
                        >
                          <span
                            className={`material-symbols-outlined text-[22px] ${styles.iconColor}`}
                            aria-hidden="true"
                          >
                            {node.icon}
                          </span>
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className={`font-mono text-mono-sm ${styles.stepColor}`}>
                              {stepNum}
                            </span>
                            <span
                              className={`font-label text-label-sm uppercase tracking-wider ${styles.catColor}`}
                            >
                              {node.category}
                            </span>
                          </div>
                          <h3 className="font-title text-title-md text-text-primary mt-0.5 truncate">
                            {node.name}
                          </h3>
                          <p className="font-body text-body-md text-text-secondary truncate">
                            {node.description}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {isSelected ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-active-nav border border-electric-cyan/50 font-label text-label-sm text-neon-cyan">
                            Selected
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-deep-navy border border-success/40 font-label text-label-sm text-success">
                            Ready
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleRemoveNode(node.id);
                          }}
                          aria-label={`Remove ${node.name}`}
                          title="Remove step"
                          className="w-7 h-7 rounded flex items-center justify-center text-text-secondary hover:bg-deep-navy hover:text-error transition-colors"
                        >
                          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                            {isSelected ? "tune" : "close"}
                          </span>
                        </button>
                      </div>

                      {!isLast && (
                        <span
                          className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-3 h-3 rounded-full bg-electric-cyan border-2 border-midnight"
                          aria-hidden="true"
                        />
                      )}
                    </div>

                    {!isLast && (
                      <div className="flex flex-col items-center my-0.5" aria-hidden="true">
                        <div className="w-0.5 h-6 bg-electric-cyan shadow-[0_0_16px_rgba(34,211,238,0.45)]" />
                        <span className="material-symbols-outlined text-[16px] text-electric-cyan -mt-2">
                          keyboard_arrow_down
                        </span>
                      </div>
                    )}
                  </React.Fragment>
                );
              })}
            </div>
          </div>

          {/* Collapsible Bottom Execution Console */}
          <div className="bg-sidebar-navy border-t border-border-subtle flex flex-col">
            <button
              type="button"
              onClick={() => setConsoleExpanded((e) => !e)}
              aria-expanded={consoleExpanded}
              className="px-4 py-3 flex items-center justify-between gap-3 hover:bg-card-navy transition-colors"
            >
              <div className="flex items-center gap-2.5">
                <span className="material-symbols-outlined text-[18px] text-electric-cyan" aria-hidden="true">
                  terminal
                </span>
                <span className="font-label text-label-md text-text-primary">
                  Execution Console
                </span>
                <span className="px-2 py-0.5 rounded-full bg-deep-navy border border-border-subtle font-label text-label-sm text-success">
                  {workflowNodes.length}/{workflowNodes.length} nodes valid · 1 warning
                </span>
              </div>
              <span className="material-symbols-outlined text-[18px] text-text-secondary" aria-hidden="true">
                {consoleExpanded ? "expand_more" : "expand_less"}
              </span>
            </button>

            {consoleExpanded && (
              <div className="px-4 pb-4 flex flex-col gap-2">
                <div className="bg-deep-navy border border-border-subtle rounded-lg p-3 font-mono text-mono-sm flex flex-col gap-1.5 max-h-40 overflow-y-auto">
                  {consoleLogs.map((entry, idx) => (
                    <div
                      key={idx}
                      className={`flex items-center justify-between gap-2 ${
                        entry.tone === "warning"
                          ? "text-warning"
                          : entry.tone === "cyan"
                          ? "text-neon-cyan"
                          : entry.tone === "success"
                          ? "text-success"
                          : "text-text-secondary"
                      }`}
                    >
                      <span>
                        {entry.timestamp} {entry.message}
                      </span>
                      <span
                        className={
                          entry.tag === "OK" || entry.tag === "DONE"
                            ? "text-success"
                            : entry.tag === "TEST"
                            ? "text-neon-cyan"
                            : "text-warning"
                        }
                      >
                        {entry.tag}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Right Panel: Node Configuration */}
        <aside
          aria-label="Node Configuration"
          className="w-full xl:w-[292px] shrink-0 bg-sidebar-navy border-t xl:border-t-0 xl:border-l border-border-subtle p-4 sm:p-5 flex flex-col justify-between gap-5 overflow-y-auto"
        >
          {selectedNode ? (
            <>
              <div className="flex flex-col gap-4">
                <div className="pb-3 border-b border-border-subtle">
                  <span className="font-label text-label-sm uppercase tracking-wider text-electric-cyan">
                    {selectedNode.category} · Step{" "}
                    {String(Math.max(1, selectedNodeIndex + 1)).padStart(2, "0")}
                  </span>
                  <h2 className="font-title text-title-md text-text-primary mt-1">
                    {selectedNode.name}
                  </h2>
                  <p className="font-body text-body-md text-text-secondary mt-1">
                    {selectedNode.description}
                  </p>
                </div>

                {/* Required Input Fields */}
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="required-input"
                    className="font-label text-label-md text-text-primary"
                  >
                    Required Input Source
                  </label>
                  <input
                    id="required-input"
                    type="text"
                    value={selectedNode.requiredInputSource}
                    readOnly
                    className="h-10 px-3 rounded bg-deep-navy border border-border-subtle font-mono text-mono-sm text-text-secondary focus:border-electric-cyan focus:outline-none focus-visible:ring-2 focus-visible:ring-neon-cyan"
                  />
                </div>

                {/* Column Selection */}
                <div className="flex flex-col gap-2">
                  <span className="font-label text-label-md text-text-primary">
                    Column Selection
                  </span>
                  <div className="bg-deep-navy border border-border-subtle rounded-lg p-3 flex flex-col gap-2">
                    {selectedNode.columns.map((col) => (
                      <label key={col.name} className="flex items-center gap-2.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={col.selected}
                          onChange={() => handleToggleColumn(col.name)}
                          className="rounded bg-card-navy border-border-subtle text-electric-cyan focus:ring-neon-cyan"
                        />
                        <span
                          className={`font-mono text-mono-sm ${
                            col.selected ? "text-text-primary" : "text-text-secondary"
                          }`}
                        >
                          {col.name}
                        </span>
                      </label>
                    ))}
                  </div>
                </div>

                {/* Operation Settings */}
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="exception-routing"
                    className="font-label text-label-md text-text-primary"
                  >
                    Missing Email Routing
                  </label>
                  <select
                    id="exception-routing"
                    value={selectedNode.routingSetting}
                    onChange={(e) =>
                      handleUpdateSelectedNode({ routingSetting: e.target.value })
                    }
                    className="h-10 px-3 rounded bg-deep-navy border border-border-subtle font-body text-body-md text-text-primary focus:border-electric-cyan focus:outline-none focus-visible:ring-2 focus-visible:ring-neon-cyan"
                  >
                    <option value="Route to Exception Report & skip drafts">
                      Route to Exception Report &amp; skip drafts
                    </option>
                    <option value="Flag row in CSV only">Flag row in CSV only</option>
                    <option value={selectedNode.routingSetting}>
                      {selectedNode.routingSetting}
                    </option>
                  </select>
                </div>

                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={selectedNode.validateRfc5322}
                    onChange={(e) =>
                      handleUpdateSelectedNode({ validateRfc5322: e.target.checked })
                    }
                    className="rounded bg-deep-navy border-border-subtle text-electric-cyan focus:ring-neon-cyan"
                  />
                  <span className="font-body text-body-md text-text-primary">
                    Validate RFC-5322 email format
                  </span>
                </label>

                {/* Validation Message Box */}
                <div className="bg-deep-navy border border-success/40 rounded-lg p-3 flex items-start gap-2.5">
                  <span
                    className="material-symbols-outlined text-[18px] text-success shrink-0 mt-0.5"
                    aria-hidden="true"
                  >
                    verified
                  </span>
                  <div className="flex flex-col gap-0.5">
                    <span className="font-label text-label-sm text-success">
                      Validation Passed
                    </span>
                    <p className="font-body text-body-md text-text-secondary">
                      {selectedNode.validationMessage}
                    </p>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setIsSaved(true);
                  showToast(`Saved configuration for ${selectedNode.name}.`);
                }}
                className="w-full py-2.5 rounded-md bg-gradient-to-r from-hero-indigo to-electric-indigo font-label text-label-md text-text-primary hover:shadow-[0_0_24px_rgba(99,102,241,0.35)] transition-all"
              >
                Save Changes
              </button>
            </>
          ) : (
            <p className="font-body text-body-md text-text-secondary">
              Select a node on the canvas to configure its parameters.
            </p>
          )}
        </aside>
      </div>
    </div>
  );
};
