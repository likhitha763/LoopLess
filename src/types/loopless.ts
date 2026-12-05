export type AppRoute =
  | "dashboard"
  | "ai-assistant"
  | "my-automations"
  | "templates"
  | "workflow-builder"
  | "data-cleaner"
  | "message-studio"
  | "execution-history"
  | "analytics"
  | "settings"
  | "help-support";

export type AutomationStatus = "active" | "draft" | "paused" | "completed" | "failed";
export type ContentOwner = "system" | "user";

export interface AutomationItem {
  id: string;
  owner?: ContentOwner;
  createdAtISO?: string;
  updatedAt?: string;
  tags?: string[];
  title: string;
  description: string;
  category: "Data" | "Comms" | "Reporting" | "Files";
  status: AutomationStatus;
  icon: string;
  iconColorClass: string;
  createdAt: string;
  lastRun: string;
  runs: number;
  stepsCount: number;
  prompt?: string;
}

export interface TemplateItem {
  id: string;
  owner?: ContentOwner;
  createdAtISO?: string;
  updatedAt?: string;
  favorite?: boolean;
  title: string;
  description: string;
  category:
    | "Data Management"
    | "Productivity"
    | "Communication"
    | "Reporting"
    | "File Management"
    | "Education";
  categoryColorClass: string;
  icon: string;
  iconColorClass: string;
  difficulty: "Beginner" | "Intermediate";
  setupTime: string;
  diagramSteps: string[];
  targetRoute: AppRoute;
}

export type NodeCategory = "Trigger" | "Data Operation" | "AI Operation" | "Output Operation";

export interface WorkflowNode {
  id: string;
  name: string;
  category: NodeCategory;
  description: string;
  icon: string;
  status: "Ready" | "Selected" | "Running" | "Completed" | "Warning";
  requiredInputSource: string;
  columns: { name: string; selected: boolean }[];
  routingSetting: string;
  validateRfc5322: boolean;
  validationMessage: string;
}

export interface ExecutionStepLog {
  label: string;
  status: "success" | "warning" | "error";
}

export interface ExecutionRecord {
  id: string;
  automationName: string;
  dateTime: string;
  duration: string;
  status: "Completed" | "Running" | "Failed" | "Pending";
  originalPrompt: string;
  stepLogs: ExecutionStepLog[];
  rowsProcessed?: number;
}

export type ActivityEventType = "trigger" | "success" | "failure";

export interface ActivityEvent {
  id: string;
  type: ActivityEventType;
  automationName: string;
  summary: string;
  timestamp: string;
  duration?: string;
  executionId?: string;
  triggerSource?: string;
  originalPrompt?: string;
  stepLogs?: ExecutionStepLog[];
}

export interface AIPlanStep {
  title: string;
  description: string;
  category: string;
  icon: string;
}

export interface AIWorkflowPlan {
  title: string;
  understanding: string;
  requiredInputs: string;
  expectedOutputs: string;
  estimatedTime: string;
  steps: AIPlanStep[];
}

export interface CleaningOperationsState {
  removeDuplicates: boolean;
  removeEmptyRows: boolean;
  findMissingValues: boolean;
  trimWhitespace: boolean;
  standardizeText: boolean;
  normalizeDates: boolean;
  validateEmails: boolean;
  filterColumns: boolean;
}

export type DiffRowState = "valid" | "modified" | "removed" | "missing";

export interface SpreadsheetRow {
  rowIndex: number;
  studentId: string;
  fullName: string;
  rawFullName?: string;
  email: string;
  rawEmail?: string;
  program: string;
  enrolled: string;
  rawEnrolled?: string;
  state: DiffRowState;
  statusLabel: string;
  note?: string;
}

export interface GeneratedMessageItem {
  id: string;
  recipient: string;
  email: string;
  deadline: string;
  eventName: string;
  messagePreview: string;
  fullMessage: string;
  status: "Ready" | "Skipped";
}

export interface IntegrationItem {
  id: string;
  name: string;
  status: "Connected" | "Not Connected" | "Coming Soon";
}

export interface WorkspaceSettings {
  fullName: string;
  email: string;
  roleTitle: string;
  compactTables: boolean;
  humanApprovalRequired: boolean;
  emailNotifications: boolean;
  twoFactorEnabled: boolean;
}

export interface NotificationItem {
  id: string;
  title: string;
  detail: string;
  time: string;
  unread: boolean;
}
