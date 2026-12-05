import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import {
  INITIAL_ACTIVITY_HISTORY,
  INITIAL_AI_PLAN,
  INITIAL_AUTOMATIONS,
  INITIAL_EXECUTIONS,
  INITIAL_INTEGRATIONS,
  INITIAL_NOTIFICATIONS,
  INITIAL_RAW_CSV_ROWS,
  INITIAL_SETTINGS,
  INITIAL_TEMPLATES,
  INITIAL_WORKFLOW_NODES,
} from "../data/initialData";
import type {
  ActivityEvent,
  AIWorkflowPlan,
  AppRoute,
  AutomationItem,
  CleaningOperationsState,
  ExecutionRecord,
  IntegrationItem,
  NotificationItem,
  TemplateItem,
  WorkflowNode,
  WorkspaceSettings,
} from "../types/loopless";
import type { RawCsvRow } from "../utils/csvEngine";
import {
  deleteRecord,
  duplicateRecord,
  makeRecordId,
  readCollection,
  updateRecord,
  writeCollection,
} from "../services/storageService";

interface WorkspaceContextValue {
  theme: "dark" | "light";
  toggleTheme: () => void;
  activeRoute: AppRoute;
  navigate: (route: AppRoute) => void;
  sidebarOpen: boolean;
  setSidebarOpen: (open: boolean) => void;
  searchModalOpen: boolean;
  setSearchModalOpen: (open: boolean) => void;
  toastMessage: string | null;
  showToast: (msg: string) => void;
  automations: AutomationItem[];
  totalAutomationCount: number;
  createAutomation: (title: string, description: string, category: AutomationItem["category"]) => void;
  updateAutomation: (id: string, patch: Partial<AutomationItem>) => void;
  duplicateAutomation: (id: string) => void;
  deleteAutomation: (id: string) => void;
  executions: ExecutionRecord[];
  activityHistory: ActivityEvent[];
  templates: TemplateItem[];
  createTemplate: (
    title: string,
    description: string,
    category: TemplateItem["category"],
    diagramSteps?: string[]
  ) => void;
  updateTemplate: (id: string, patch: Partial<TemplateItem>) => void;
  duplicateTemplate: (id: string) => void;
  deleteTemplate: (id: string) => void;
  workflowTitle: string;
  setWorkflowTitle: (title: string) => void;
  workflowNodes: WorkflowNode[];
  setWorkflowNodes: React.Dispatch<React.SetStateAction<WorkflowNode[]>>;
  pendingAiPrompt: string;
  setPendingAiPrompt: (prompt: string) => void;
  aiPlan: AIWorkflowPlan;
  setAiPlan: (plan: AIWorkflowPlan) => void;
  csvFilename: string;
  csvSizeLabel: string;
  rawCsvRows: RawCsvRow[];
  isSampleDataset: boolean;
  loadCsvDataset: (filename: string, sizeLabel: string, rows: RawCsvRow[], isSample?: boolean) => void;
  cleaningOps: CleaningOperationsState;
  setCleaningOps: React.Dispatch<React.SetStateAction<CleaningOperationsState>>;
  settings: WorkspaceSettings;
  updateSettings: (next: Partial<WorkspaceSettings>) => void;
  integrations: IntegrationItem[];
  toggleIntegration: (id: string) => void;
  notifications: NotificationItem[];
  markAllNotificationsRead: () => void;
  runAutomationByName: (name: string, prompt?: string) => ExecutionRecord;
  savePlanAsAutomation: (plan: AIWorkflowPlan) => void;
  loadTemplateToWorkspace: (template: TemplateItem) => void;
  loadPlanIntoBuilder: (plan: AIWorkflowPlan) => void;
  clearStoredHistory: () => void;
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

const STORAGE_KEY = "loopless_workspace_v2";
const THEME_STORAGE_KEY = "loopless_theme";
const AUTOMATIONS_STORAGE_KEY = "loopless_automations_v1";
const TEMPLATES_STORAGE_KEY = "loopless_templates_v1";

function isAutomationItem(value: unknown): value is AutomationItem {
  if (!value || typeof value !== "object") return false;
  const item = value as Partial<AutomationItem>;
  return typeof item.id === "string" && typeof item.title === "string" &&
    typeof item.description === "string" && typeof item.runs === "number";
}

function isTemplateItem(value: unknown): value is TemplateItem {
  if (!value || typeof value !== "object") return false;
  const item = value as Partial<TemplateItem>;
  return typeof item.id === "string" && typeof item.title === "string" &&
    typeof item.description === "string" && Array.isArray(item.diagramSteps);
}

function loadTheme(): "dark" | "light" {
  try {
    return localStorage.getItem(THEME_STORAGE_KEY) === "light" ? "light" : "dark";
  } catch {
    return "dark";
  }
}

function loadPersistedState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export const WorkspaceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const persisted = useMemo(() => loadPersistedState(), []);
  const legacyAutomations = Array.isArray(persisted?.automations)
    ? persisted.automations.filter(isAutomationItem)
    : INITIAL_AUTOMATIONS;
  const legacyTemplates = Array.isArray(persisted?.templates)
    ? persisted.templates.filter(isTemplateItem)
    : INITIAL_TEMPLATES;
  const automationCollection = useMemo(
    () => readCollection(
      AUTOMATIONS_STORAGE_KEY,
      legacyAutomations,
      isAutomationItem
    ),
    []
  );
  const templateCollection = useMemo(
    () => readCollection(
      TEMPLATES_STORAGE_KEY,
      legacyTemplates,
      isTemplateItem
    ),
    []
  );

  const [theme, setTheme] = useState<"dark" | "light">(loadTheme);
  const [activeRoute, setActiveRoute] = useState<AppRoute>("dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searchModalOpen, setSearchModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const [automations, setAutomations] = useState<AutomationItem[]>(() =>
    automationCollection.value.map((item) => ({
      ...item,
      owner: item.owner ?? (INITIAL_AUTOMATIONS.some((seed) => seed.id === item.id) ? "system" : "user"),
    }))
  );
  const [extraTotalOffset, setExtraTotalOffset] = useState<number>(
    persisted?.extraTotalOffset ?? 18
  );
  const [executions, setExecutions] = useState<ExecutionRecord[]>(
    persisted?.executions ?? INITIAL_EXECUTIONS
  );
  const [activityHistory, setActivityHistory] = useState<ActivityEvent[]>(
    persisted?.activityHistory ?? INITIAL_ACTIVITY_HISTORY
  );
  const [templates, setTemplates] = useState<TemplateItem[]>(() =>
    templateCollection.value.map((item) => ({
      ...item,
      owner: item.owner ?? (INITIAL_TEMPLATES.some((seed) => seed.id === item.id) ? "system" : "user"),
    }))
  );
  const [workflowTitle, setWorkflowTitle] = useState<string>(
    persisted?.workflowTitle ?? "Student Data Cleanup"
  );
  const [workflowNodes, setWorkflowNodes] = useState<WorkflowNode[]>(
    persisted?.workflowNodes ?? INITIAL_WORKFLOW_NODES
  );
  const [pendingAiPrompt, setPendingAiPrompt] = useState<string>("");
  const [aiPlan, setAiPlan] = useState<AIWorkflowPlan>(persisted?.aiPlan ?? INITIAL_AI_PLAN);

  const [csvFilename, setCsvFilename] = useState<string>(
    persisted?.csvFilename ?? "student_roster_fall.csv"
  );
  const [csvSizeLabel, setCsvSizeLabel] = useState<string>(
    persisted?.csvSizeLabel ?? "184 KB"
  );
  const [rawCsvRows, setRawCsvRows] = useState<RawCsvRow[]>(
    persisted?.rawCsvRows ?? INITIAL_RAW_CSV_ROWS
  );
  const [isSampleDataset, setIsSampleDataset] = useState<boolean>(
    persisted?.isSampleDataset ?? true
  );
  const [cleaningOps, setCleaningOps] = useState<CleaningOperationsState>(
    persisted?.cleaningOps ?? {
      removeDuplicates: true,
      removeEmptyRows: true,
      findMissingValues: true,
      trimWhitespace: true,
      standardizeText: false,
      normalizeDates: false,
      validateEmails: true,
      filterColumns: false,
    }
  );
  const [settings, setSettings] = useState<WorkspaceSettings>(
    persisted?.settings ?? INITIAL_SETTINGS
  );
  const [integrations, setIntegrations] = useState<IntegrationItem[]>(
    persisted?.integrations ?? INITIAL_INTEGRATIONS
  );
  const [notifications, setNotifications] = useState<NotificationItem[]>(INITIAL_NOTIFICATIONS);

  useEffect(() => {
    if (automationCollection.error) setToastMessage("Saved automations could not be read. Default examples were loaded.");
    if (templateCollection.error) setToastMessage("Saved templates could not be read. Default examples were loaded.");
  }, []);

  useEffect(() => {
    try {
      writeCollection(AUTOMATIONS_STORAGE_KEY, automations);
      writeCollection(TEMPLATES_STORAGE_KEY, templates);
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          automations,
          extraTotalOffset,
          executions,
          activityHistory,
          workflowTitle,
          workflowNodes,
          aiPlan,
          csvFilename,
          csvSizeLabel,
          rawCsvRows,
          isSampleDataset,
          cleaningOps,
          settings,
          integrations,
          templates,
        })
      );
    } catch (error) {
      console.error("Unable to persist workspace content.", error);
      setToastMessage("Unable to save workspace data. Browser storage may be full or unavailable.");
    }
  }, [
    automations,
    extraTotalOffset,
    executions,
    activityHistory,
    workflowTitle,
    workflowNodes,
    aiPlan,
    csvFilename,
    csvSizeLabel,
    rawCsvRows,
    isSampleDataset,
    cleaningOps,
    settings,
    integrations,
    automations,
    templates,
  ]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchModalOpen((prev) => !prev);
      }
      if (e.key === "Escape") {
        setSearchModalOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  const toggleTheme = useCallback(() => {
    const next = theme === "dark" ? "light" : "dark";
    document.documentElement.classList.add("theme-transitioning");
    window.setTimeout(() => {
      document.documentElement.classList.remove("theme-transitioning");
    }, 220);
    setTheme(next);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch (error) {
      console.error("Unable to save the theme preference.", error);
    }
  }, [theme]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.classList.toggle("dark", theme === "dark");
    document.documentElement.classList.toggle("light", theme === "light");
  }, [theme]);

  useEffect(() => {
    if (!toastMessage) return;
    const t = setTimeout(() => setToastMessage(null), 3200);
    return () => clearTimeout(t);
  }, [toastMessage]);

  const navigate = useCallback((route: AppRoute) => {
    setActiveRoute(route);
    setSidebarOpen(false);
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  }, []);

  const loadCsvDataset = useCallback(
    (filename: string, sizeLabel: string, rows: RawCsvRow[], isSample = false) => {
      setCsvFilename(filename);
      setCsvSizeLabel(sizeLabel);
      setRawCsvRows(rows);
      setIsSampleDataset(isSample);
      if (!isSample) {
        const now = new Date();
        const timeStr = `Dec ${String(now.getDate()).padStart(2, "0")}, ${String(
          now.getHours()
        ).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
        const triggerEvent: ActivityEvent = {
          id: `act-csv-${Date.now()}`,
          type: "trigger",
          automationName: "Dataset Ingestion",
          summary: `Triggered via CSV upload (${filename} · ${rows.length} rows, ${sizeLabel})`,
          timestamp: timeStr,
          triggerSource: "CSV Upload",
          originalPrompt: `Ingest and validate ${filename} (${rows.length} rows) in workspace.`,
          stepLogs: [
            { label: `✓ Trigger: Uploaded ${filename} (${sizeLabel})`, status: "success" },
            { label: `✓ Parsed ${rows.length} dataset rows cleanly`, status: "success" },
          ],
        };
        setActivityHistory((prev) => [triggerEvent, ...prev]);
      }
    },
    []
  );

  const createAutomation = useCallback(
    (title: string, description: string, category: AutomationItem["category"]) => {
      const cleanTitle = title.trim();
      const cleanDescription = description.trim();
      if (!cleanTitle || !cleanDescription) {
        showToast("Automation name and description are required.");
        return;
      }

      const now = new Date().toISOString();
      const automation: AutomationItem = {
        id: makeRecordId("auto"),
        owner: "user",
        createdAtISO: now,
        updatedAt: now,
        title: cleanTitle,
        description: cleanDescription,
        category,
        status: "draft",
        icon: "auto_awesome",
        iconColorClass: "text-electric-cyan",
        createdAt: "Created Today",
        lastRun: "Not yet run",
        runs: 0,
        stepsCount: 0,
      };
      setAutomations((current) => [automation, ...current]);
      showToast(`Created "${cleanTitle}".`);
    },
    [showToast]
  );

  const updateAutomation = useCallback(
    (id: string, patch: Partial<AutomationItem>) => {
      const existing = automations.find((item) => item.id === id);
      if (!existing || existing.owner !== "user") {
        showToast("Only your automations can be edited. Duplicate an example to customize it.");
        return;
      }
      if (patch.title !== undefined && !patch.title.trim()) {
        showToast("Automation name cannot be empty.");
        return;
      }
      if (patch.description !== undefined && !patch.description.trim()) {
        showToast("Automation description cannot be empty.");
        return;
      }

      setAutomations((current) =>
        updateRecord(current, id, {
          ...patch,
          title: patch.title?.trim(),
          description: patch.description?.trim(),
          owner: "user",
        })
      );
      showToast("Automation changes saved.");
    },
    [automations, showToast]
  );

  const duplicateAutomation = useCallback(
    (id: string) => {
      const source = automations.find((item) => item.id === id);
      if (!source) return;
      const now = new Date().toISOString();
      const duplicate: AutomationItem = {
        ...source,
        id: makeRecordId("auto"),
        owner: "user",
        createdAtISO: now,
        updatedAt: now,
        title: `${source.title} (Copy)`,
        createdAt: "Created Today",
        lastRun: "Not yet run",
        runs: 0,
        status: "draft",
      };
      setAutomations((current) => [duplicate, ...current]);
      showToast(`Created a copy of "${source.title}".`);
    },
    [automations, showToast]
  );

  const deleteAutomation = useCallback(
    (id: string) => {
      const existing = automations.find((item) => item.id === id);
      if (!existing || existing.owner !== "user") {
        showToast("System examples cannot be deleted.");
        return;
      }
      setAutomations((current) => deleteRecord(current, id));
      showToast(`Deleted "${existing.title}".`);
    },
    [automations, showToast]
  );

  const createTemplate = useCallback(
    (
      title: string,
      description: string,
      category: TemplateItem["category"],
      diagramSteps = ["Manual Start", "Configure workflow", "Review outputs"]
    ) => {
      const cleanTitle = title.trim();
      const cleanDescription = description.trim();
      if (!cleanTitle || !cleanDescription) {
        showToast("Template name and description are required.");
        return;
      }
      const now = new Date().toISOString();
      const template: TemplateItem = {
        id: makeRecordId("template"),
        owner: "user",
        createdAtISO: now,
        updatedAt: now,
        favorite: false,
        title: cleanTitle,
        description: cleanDescription,
        category,
        categoryColorClass: "text-electric-cyan",
        icon: "auto_awesome",
        iconColorClass: "text-electric-cyan",
        difficulty: "Beginner",
        setupTime: "Custom",
        diagramSteps,
        targetRoute: "workflow-builder",
      };
      setTemplates((current) => [template, ...current]);
      showToast(`Created template "${cleanTitle}".`);
    },
    [showToast]
  );

  const updateTemplate = useCallback(
    (id: string, patch: Partial<TemplateItem>) => {
      const existing = templates.find((item) => item.id === id);
      if (!existing || existing.owner !== "user") {
        showToast("System templates cannot be edited. Duplicate one to customize it.");
        return;
      }
      if (patch.title !== undefined && !patch.title.trim()) {
        showToast("Template name cannot be empty.");
        return;
      }
      if (patch.description !== undefined && !patch.description.trim()) {
        showToast("Template description cannot be empty.");
        return;
      }
      setTemplates((current) =>
        updateRecord(current, id, {
          ...patch,
          title: patch.title?.trim(),
          description: patch.description?.trim(),
          owner: "user",
        })
      );
      showToast("Template changes saved.");
    },
    [templates, showToast]
  );

  const duplicateTemplate = useCallback(
    (id: string) => {
      const source = templates.find((item) => item.id === id);
      if (!source) return;
      const now = new Date().toISOString();
      const duplicate: TemplateItem = {
        ...source,
        id: makeRecordId("template"),
        owner: "user",
        createdAtISO: now,
        updatedAt: now,
        favorite: false,
        title: `${source.title} (Copy)`,
      };
      setTemplates((current) => [duplicate, ...current]);
      showToast(`Created a copy of "${source.title}".`);
    },
    [templates, showToast]
  );

  const deleteTemplate = useCallback(
    (id: string) => {
      const existing = templates.find((item) => item.id === id);
      if (!existing || existing.owner !== "user") {
        showToast("System templates cannot be deleted.");
        return;
      }
      setTemplates((current) => deleteRecord(current, id));
      showToast(`Deleted template "${existing.title}".`);
    },
    [templates, showToast]
  );

  const runAutomationByName = useCallback(
    (name: string, prompt?: string): ExecutionRecord => {
      const nextNum = 9483 + executions.length;
      const now = new Date();
      const timeStr = `Dec ${String(now.getDate()).padStart(2, "0")}, ${String(
        now.getHours()
      ).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
      const rowCount = isSampleDataset ? 420 : rawCsvRows.length;

      const newExec: ExecutionRecord = {
        id: `EXE-${nextNum}`,
        automationName: name,
        dateTime: timeStr,
        duration: "1.6s",
        status: "Completed",
        originalPrompt:
          prompt || `Run automation "${name}" on active workspace dataset.`,
        rowsProcessed: rowCount,
        stepLogs: [
          {
            label: `✓ Step 1: Loaded ${csvFilename} (${rowCount} rows)`,
            status: "success",
          },
          {
            label: "✓ Step 2: Applied configured pipeline rules cleanly",
            status: "success",
          },
          {
            label: "✓ Step 3: Packaged outputs for review & export",
            status: "success",
          },
        ],
      };

      const successEvent: ActivityEvent = {
        id: `act-ok-${Date.now()}-${nextNum}`,
        type: "success",
        automationName: name,
        summary: `Completed on ${csvFilename} (${rowCount} rows) in ${newExec.duration}`,
        timestamp: timeStr,
        duration: newExec.duration,
        executionId: newExec.id,
        triggerSource: "Workspace Run",
        originalPrompt: newExec.originalPrompt,
        stepLogs: newExec.stepLogs,
      };

      const triggerEvent: ActivityEvent = {
        id: `act-trig-${Date.now()}-${nextNum}`,
        type: "trigger",
        automationName: name,
        summary: `Triggered manually on ${csvFilename} (${rowCount} rows)`,
        timestamp: timeStr,
        executionId: newExec.id,
        triggerSource: "Manual Run",
        originalPrompt: newExec.originalPrompt,
        stepLogs: [
          { label: `✓ Trigger: Initiated "${name}" (${newExec.id})`, status: "success" },
          { label: `✓ Context: ${csvFilename} (${rowCount} rows)`, status: "success" },
        ],
      };

      setExecutions((prev) => [newExec, ...prev]);
      setActivityHistory((prev) => [successEvent, triggerEvent, ...prev]);
      setAutomations((prev) =>
        prev.map((a) =>
          a.title === name
            ? {
                ...a,
                runs: a.runs + 1,
                lastRun: "Last run just now",
                status: a.status === "failed" || a.status === "paused" ? "active" : a.status,
              }
            : a
        )
      );
      setNotifications((prev) => [
        {
          id: `notif-${Date.now()}`,
          title: `${name} completed`,
          detail: `Execution ${newExec.id} finished in ${newExec.duration}.`,
          time: "Just now",
          unread: true,
        },
        ...prev,
      ]);
      return newExec;
    },
    [executions.length, isSampleDataset, rawCsvRows.length, csvFilename]
  );

  const savePlanAsAutomation = useCallback(
    (plan: AIWorkflowPlan) => {
      const exists = automations.some(
        (a) => a.title.toLowerCase() === plan.title.toLowerCase()
      );
      if (exists) {
        showToast(`"${plan.title}" is already in My Automations.`);
        return;
      }
      const newItem: AutomationItem = {
        id: `auto-${Date.now()}`,
        owner: "user",
        createdAtISO: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        title: plan.title,
        description: plan.understanding,
        category: "Data",
        status: "active",
        icon: "auto_awesome",
        iconColorClass: "text-electric-cyan",
        createdAt: "Created Today",
        lastRun: "Not yet run",
        runs: 0,
        stepsCount: plan.steps.length,
        prompt: plan.understanding,
      };
      setAutomations((prev) => [newItem, ...prev]);
      showToast(`Saved "${plan.title}" to My Automations.`);
    },
    [automations, showToast]
  );

  const loadPlanIntoBuilder = useCallback(
    (plan: AIWorkflowPlan) => {
      setWorkflowTitle(plan.title);
      const mappedNodes: WorkflowNode[] = plan.steps.map((s, idx) => {
        const cat =
          s.category === "Trigger" ||
          s.category === "Data Operation" ||
          s.category === "AI Operation" ||
          s.category === "Output Operation"
            ? s.category
            : idx === 0
            ? "Trigger"
            : idx === plan.steps.length - 1
            ? "Output Operation"
            : "Data Operation";
        return {
          id: `node-ai-${Date.now()}-${idx}`,
          name: s.title,
          category: cat,
          description: s.description,
          icon: s.icon || "bolt",
          status: idx === 0 ? "Selected" : "Ready",
          requiredInputSource:
            idx === 0
              ? `Workspace Input (${csvFilename})`
              : `Step 0${idx} · ${plan.steps[idx - 1]?.title || "Previous Step"}`,
          columns: [
            { name: "student_id", selected: true },
            { name: "full_name", selected: true },
            { name: "email", selected: true },
          ],
          routingSetting: "Route exceptions for review",
          validateRfc5322: true,
          validationMessage: "Node verified and ready for execution.",
        };
      });
      if (mappedNodes.length > 0) {
        setWorkflowNodes(mappedNodes);
      }
      navigate("workflow-builder");
      showToast(`Loaded "${plan.title}" into Workflow Builder.`);
    },
    [csvFilename, navigate, showToast]
  );

  const loadTemplateToWorkspace = useCallback(
    (template: TemplateItem) => {
      if (template.targetRoute === "workflow-builder") {
        setWorkflowTitle(template.title);
        const nodes: WorkflowNode[] = template.diagramSteps.map((stepName, idx) => {
          const cat =
            idx === 0
              ? "Trigger"
              : idx === template.diagramSteps.length - 1
              ? "Output Operation"
              : stepName.toLowerCase().includes("ai") || stepName.toLowerCase().includes("summarize")
              ? "AI Operation"
              : "Data Operation";
          return {
            id: `node-tpl-${Date.now()}-${idx}`,
            name: stepName,
            category: cat,
            description: `${template.title} · Stage ${idx + 1}`,
            icon:
              cat === "Trigger"
                ? "upload_file"
                : cat === "AI Operation"
                ? "auto_awesome"
                : cat === "Output Operation"
                ? "download_done"
                : "filter_alt",
            status: idx === 0 ? "Selected" : "Ready",
            requiredInputSource:
              idx === 0 ? `Upload (${csvFilename})` : `Step 0${idx} Output`,
            columns: [
              { name: "student_id", selected: true },
              { name: "email", selected: true },
            ],
            routingSetting: "Standard template routing",
            validateRfc5322: true,
            validationMessage: "Template node configured cleanly.",
          };
        });
        setWorkflowNodes(nodes);
      }
      navigate(template.targetRoute);
      showToast(`Loaded "${template.title}" template.`);
    },
    [csvFilename, navigate, showToast]
  );

  const updateSettings = useCallback((next: Partial<WorkspaceSettings>) => {
    setSettings((prev) => ({ ...prev, ...next }));
  }, []);

  const toggleIntegration = useCallback(
    (id: string) => {
      setIntegrations((prev) =>
        prev.map((item) => {
          if (item.id !== id || item.status === "Coming Soon") return item;
          const nextStatus = item.status === "Connected" ? "Not Connected" : "Connected";
          showToast(`${item.name} ${nextStatus === "Connected" ? "connected" : "disconnected"}.`);
          return { ...item, status: nextStatus };
        })
      );
    },
    [showToast]
  );

  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })));
  }, []);

  const clearStoredHistory = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setAutomations(INITIAL_AUTOMATIONS);
    setExtraTotalOffset(18);
    setExecutions(INITIAL_EXECUTIONS);
    setActivityHistory(INITIAL_ACTIVITY_HISTORY);
    setWorkflowTitle("Student Data Cleanup");
    setWorkflowNodes(INITIAL_WORKFLOW_NODES);
    setAiPlan(INITIAL_AI_PLAN);
    setCsvFilename("student_roster_fall.csv");
    setCsvSizeLabel("184 KB");
    setRawCsvRows(INITIAL_RAW_CSV_ROWS);
    setIsSampleDataset(true);
    showToast("Stored session history cleared.");
  }, [showToast]);

  const totalAutomationCount = automations.filter((item) => item.owner === "user").length;

  const value: WorkspaceContextValue = {
    theme,
    toggleTheme,
    activeRoute,
    navigate,
    sidebarOpen,
    setSidebarOpen,
    searchModalOpen,
    setSearchModalOpen,
    toastMessage,
    showToast,
    automations,
    totalAutomationCount,
    createAutomation,
    updateAutomation,
    duplicateAutomation,
    deleteAutomation,
    executions,
    activityHistory,
    templates,
    createTemplate,
    updateTemplate,
    duplicateTemplate,
    deleteTemplate,
    workflowTitle,
    setWorkflowTitle,
    workflowNodes,
    setWorkflowNodes,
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
    setCleaningOps,
    settings,
    updateSettings,
    integrations,
    toggleIntegration,
    notifications,
    markAllNotificationsRead,
    runAutomationByName,
    savePlanAsAutomation,
    loadTemplateToWorkspace,
    loadPlanIntoBuilder,
    clearStoredHistory,
  };

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
};

export function useWorkspace() {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) throw new Error("useWorkspace must be used inside WorkspaceProvider");
  return ctx;
}
