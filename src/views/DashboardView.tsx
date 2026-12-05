import React, { useMemo, useRef, useState } from "react";
import { useWorkspace } from "../context/WorkspaceContext";
import { parseCsvText } from "../utils/csvEngine";
import type { ActivityEvent, ActivityEventType } from "../types/loopless";

type ActivityFilter = "all" | ActivityEventType;

export const DashboardView: React.FC = () => {
  const {
    navigate,
    setSidebarOpen,
    setSearchModalOpen,
    showToast,
    totalAutomationCount,
    executions,
    activityHistory,
    runAutomationByName,
    setPendingAiPrompt,
    settings,
    notifications,
    markAllNotificationsRead,
    loadCsvDataset,
    loadTemplateToWorkspace,
    templates,
  } = useWorkspace();

  const [promptInput, setPromptInput] = useState("");
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [activityFilter, setActivityFilter] = useState<ActivityFilter>("all");
  const [selectedActivity, setSelectedActivity] = useState<ActivityEvent | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const initials =
    settings.fullName
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() ?? "")
      .join("") || "L";

  const unreadCount = notifications.filter((n) => n.unread).length;

  const totalExecCount = 124 + executions.length;
  const completedCount = executions.filter((e) => e.status === "Completed").length;
  const baseSuccessRate = (
    ((120 + completedCount) / Math.max(1, 124 + executions.length)) *
    100
  ).toFixed(1);

  const handleQuickPromptSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = promptInput.trim();
    if (!cleaned) {
      showToast("Enter a task description or choose an example prompt.");
      return;
    }
    setPendingAiPrompt(cleaned);
    showToast("Opening AI Assistant with your workflow prompt...");
    navigate("ai-assistant");
  };

  const handleFileAttach = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const parsed = parseCsvText(text);
    const kb = Math.max(1, Math.round(file.size / 1024));
    loadCsvDataset(file.name, `${kb} KB`, parsed.rows, false);
    showToast(`Attached ${file.name} (${parsed.rows.length} rows).`);
    e.target.value = "";
  };

  const activityCounts = useMemo(
    () => ({
      all: activityHistory.length,
      trigger: activityHistory.filter((e) => e.type === "trigger").length,
      success: activityHistory.filter((e) => e.type === "success").length,
      failure: activityHistory.filter((e) => e.type === "failure").length,
    }),
    [activityHistory]
  );

  const filteredActivity = useMemo(() => {
    if (activityFilter === "all") return activityHistory;
    return activityHistory.filter((e) => e.type === activityFilter);
  }, [activityHistory, activityFilter]);

  const eventMeta = (type: ActivityEventType) => {
    if (type === "trigger") {
      return {
        label: "Triggered",
        icon: "bolt",
        textClass: "text-electric-cyan",
        borderClass: "border-electric-cyan/40",
      };
    }
    if (type === "success") {
      return {
        label: "Success",
        icon: "check_circle",
        textClass: "text-success",
        borderClass: "border-success/40",
      };
    }
    return {
      label: "Failed",
      icon: "error",
      textClass: "text-error",
      borderClass: "border-error/40",
    };
  };

  return (
    <div className="flex-1 min-w-0 flex flex-col">
      {/* Top Header (72px) */}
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
                Dashboard
              </h1>
              <span className="hidden sm:inline-flex items-center gap-1.5 font-label text-label-sm text-text-secondary">
                <span aria-hidden="true">/</span>
                <span>Command Center</span>
              </span>
            </div>
            <p className="hidden md:block font-label text-label-sm text-text-secondary truncate">
              Stop repeating. Start automating.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setSearchModalOpen(true)}
            aria-label="Global search"
            title="Search workflows (⌘K)"
            className="inline-flex items-center gap-2 h-10 px-3 rounded bg-deep-navy border border-border-subtle text-text-secondary hover:bg-elevated-navy hover:text-text-primary transition-colors"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              search
            </span>
            <span className="hidden sm:inline font-label text-label-md">Search</span>
            <kbd className="hidden md:inline-flex items-center px-1.5 py-0.5 rounded-sm bg-card-navy border border-border-subtle font-mono text-mono-sm text-text-secondary">
              ⌘K
            </kbd>
          </button>

          <span
            role="status"
            className="hidden sm:inline-flex items-center gap-1.5 h-10 px-3 rounded-full bg-active-nav border border-border-subtle text-neon-cyan font-label shadow-[0_0_24px_rgba(34,211,238,0.16)]"
          >
            <span className="w-2 h-2 rounded-full bg-electric-cyan" aria-hidden="true" />
            <span className="font-label text-label-sm">AI Engine Online</span>
          </span>

          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setNotifOpen((o) => !o);
                setProfileMenuOpen(false);
              }}
              aria-label="Open notifications"
              title="Notifications"
              className="relative inline-flex items-center justify-center w-10 h-10 rounded bg-deep-navy border border-border-subtle text-text-secondary hover:bg-elevated-navy hover:text-text-primary transition-colors"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                notifications
              </span>
              {unreadCount > 0 && (
                <span
                  className="absolute top-2 right-2 w-2 h-2 rounded-full bg-electric-cyan"
                  aria-hidden="true"
                />
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 mt-2 w-80 bg-elevated-navy border border-border-subtle rounded-md p-3 shadow-xl z-50 flex flex-col gap-2.5">
                <div className="flex items-center justify-between pb-2 border-b border-border-subtle">
                  <span className="font-label text-label-md text-text-primary">
                    Workspace Notifications
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      markAllNotificationsRead();
                      showToast("Marked all notifications as read.");
                    }}
                    className="font-label text-label-sm text-electric-cyan hover:text-neon-cyan"
                  >
                    Mark all read
                  </button>
                </div>
                <div className="flex flex-col gap-2 max-h-64 overflow-y-auto">
                  {notifications.map((n) => (
                    <div
                      key={n.id}
                      className={`p-2.5 rounded bg-deep-navy border ${
                        n.unread ? "border-electric-cyan/40" : "border-border-subtle"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-label text-label-sm text-text-primary">
                          {n.title}
                        </span>
                        <span className="font-mono text-mono-sm text-text-secondary shrink-0">
                          {n.time}
                        </span>
                      </div>
                      <p className="font-body text-label-sm text-text-secondary mt-0.5">
                        {n.detail}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setProfileMenuOpen((o) => !o);
                setNotifOpen(false);
              }}
              aria-expanded={profileMenuOpen}
              aria-haspopup="menu"
              aria-label="User profile menu"
              className="inline-flex items-center gap-2 h-10 pl-1.5 pr-2.5 rounded bg-deep-navy border border-border-subtle hover:bg-elevated-navy transition-colors"
            >
              <span className="w-7 h-7 rounded-full bg-active-nav border border-electric-indigo/50 flex items-center justify-center font-label text-label-sm text-neon-cyan">
                {initials}
              </span>
              <span
                className="material-symbols-outlined text-[18px] text-text-secondary"
                aria-hidden="true"
              >
                expand_more
              </span>
            </button>

            {profileMenuOpen && (
              <div
                role="menu"
                className="absolute right-0 mt-2 w-52 bg-elevated-navy border border-border-subtle rounded-md p-1.5 shadow-xl z-50"
              >
                <div className="px-3 py-2 border-b border-border-subtle mb-1">
                  <p className="font-label text-label-md text-text-primary">
                    {settings.fullName}
                  </p>
                  <p className="font-label text-label-sm text-text-secondary">
                    {settings.email}
                  </p>
                </div>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setProfileMenuOpen(false);
                    navigate("settings");
                  }}
                  className="w-full text-left block px-3 py-2 rounded-sm font-label text-label-md text-text-secondary hover:bg-card-navy hover:text-text-primary transition-colors"
                >
                  Workspace Settings
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setProfileMenuOpen(false);
                    navigate("help-support");
                  }}
                  className="w-full text-left block px-3 py-2 rounded-sm font-label text-label-md text-text-secondary hover:bg-card-navy hover:text-text-primary transition-colors"
                >
                  Help &amp; Support
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main Workspace */}
      <main className="flex-1 p-5 sm:p-7 lg:p-8 flex flex-col gap-6 max-w-[1440px] w-full mx-auto">
        {/* Top Greeting & Actions */}
        <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h2 className="font-headline text-headline-lg text-text-primary">
              Welcome back!
            </h2>
            <p className="font-body text-body-md text-text-secondary">
              Here&apos;s what&apos;s happening in your workspace.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => navigate("templates")}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded bg-elevated-navy border border-border-subtle text-text-primary hover:border-electric-indigo transition-colors font-label text-label-md whitespace-nowrap shrink-0"
            >
              Explore Templates
            </button>
            <button
              type="button"
              onClick={() => navigate("ai-assistant")}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded bg-gradient-to-r from-hero-indigo to-electric-indigo text-text-primary hover:shadow-[0_0_24px_rgba(99,102,241,0.35)] transition-all font-label text-label-md whitespace-nowrap shrink-0"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                add
              </span>
              Create Automation
            </button>
          </div>
        </section>

        {/* Wide Premium Hero Card */}
        <section
          aria-labelledby="hero-heading"
          className="dashboard-hero relative overflow-hidden rounded-lg border border-electric-indigo/40 bg-gradient-to-r from-active-nav to-hero-indigo p-6 sm:p-8 shadow-[0_0_24px_rgba(99,102,241,0.20)]"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-7 flex flex-col gap-4">
              <span className="font-label text-label-sm uppercase tracking-wider text-neon-cyan">
                YOUR AI AUTOMATION WORKSPACE
              </span>
              <h2
                id="hero-heading"
                className="font-display text-display-lg-mobile sm:text-display-lg text-text-primary text-balance"
              >
                Less repetitive work.
                <br />
                More time for what matters.
              </h2>
              <p className="font-body text-body-lg text-text-secondary max-w-xl text-pretty">
                Describe your everyday tasks and let LoopLess turn them into intelligent,
                reusable workflows.
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => navigate("ai-assistant")}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded bg-gradient-to-r from-hero-indigo to-electric-indigo text-text-primary hover:shadow-[0_0_24px_rgba(99,102,241,0.35)] transition-all font-label text-label-md whitespace-nowrap shrink-0"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    auto_awesome
                  </span>
                  Create Automation
                </button>
                <button
                  type="button"
                  onClick={() => navigate("templates")}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded bg-elevated-navy/90 border border-border-subtle text-text-primary hover:border-electric-cyan transition-colors font-label text-label-md whitespace-nowrap shrink-0"
                >
                  Explore Templates
                </button>
              </div>
            </div>

            {/* Subtle Abstract AI Workflow Node Illustration */}
            <div className="lg:col-span-5 flex items-center justify-center lg:justify-end">
              <svg
                viewBox="0 0 360 190"
                className="w-full max-w-[360px] h-auto"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M52 52 H132 C152 52 152 95 172 95 H216"
                  stroke="#22D3EE"
                  strokeWidth="1.5"
                  strokeOpacity="0.7"
                />
                <path
                  d="M52 138 H132 C152 138 152 95 172 95"
                  stroke="#67E8F9"
                  strokeWidth="1.5"
                  strokeOpacity="0.45"
                  strokeDasharray="4 4"
                />
                <path
                  d="M268 95 H312"
                  stroke="#34D399"
                  strokeWidth="1.5"
                  strokeOpacity="0.8"
                />

                <rect
                  x="14"
                  y="30"
                  width="84"
                  height="44"
                  rx="10"
                  fill="var(--surface)"
                  stroke="#6366F1"
                  strokeWidth="1.2"
                />
                <circle cx="30" cy="52" r="4" fill="#22D3EE" />
                <rect x="42" y="46" width="42" height="5" rx="2.5" fill="var(--foreground)" fillOpacity="0.85" />
                <rect x="42" y="56" width="28" height="4" rx="2" fill="var(--foreground-secondary)" fillOpacity="0.8" />

                <rect
                  x="14"
                  y="116"
                  width="84"
                  height="44"
                  rx="10"
                  fill="var(--surface)"
                  stroke="var(--border)"
                  strokeWidth="1.2"
                />
                <circle cx="30" cy="138" r="4" fill="#8B5CF6" />
                <rect x="42" y="132" width="42" height="5" rx="2.5" fill="var(--foreground)" fillOpacity="0.85" />
                <rect x="42" y="142" width="32" height="4" rx="2" fill="var(--foreground-secondary)" fillOpacity="0.8" />

                <rect
                  x="172"
                  y="68"
                  width="96"
                  height="54"
                  rx="12"
                  fill="var(--surface-elevated)"
                  stroke="#22D3EE"
                  strokeWidth="1.4"
                />
                <circle cx="190" cy="95" r="5" fill="#67E8F9" />
                <rect x="202" y="88" width="50" height="6" rx="3" fill="var(--foreground)" />
                <rect x="202" y="100" width="36" height="4" rx="2" fill="#22D3EE" fillOpacity="0.7" />

                <rect
                  x="302"
                  y="73"
                  width="44"
                  height="44"
                  rx="12"
                  fill="var(--surface)"
                  stroke="#34D399"
                  strokeWidth="1.3"
                />
                <circle cx="324" cy="95" r="6" fill="#34D399" />
              </svg>
            </div>
          </div>
        </section>

        {/* 4 Equal-Sized Metric Cards */}
        <section
          aria-label="Workspace statistics"
          className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 items-stretch"
        >
          <button
            type="button"
            onClick={() => navigate("my-automations")}
            className="h-full text-left bg-card-navy border border-border-subtle rounded-lg p-5 flex flex-col justify-between gap-3 hover:border-electric-cyan transition-colors"
          >
            <header className="w-full flex items-center justify-between gap-2">
              <span className="font-label text-label-md text-text-secondary">
                Total Automations
              </span>
              <span className="material-symbols-outlined text-[20px] text-electric-cyan" aria-hidden="true">
                bolt
              </span>
            </header>
            <div className="flex flex-col gap-1">
              <span className="font-headline text-headline-lg text-text-primary tabular-nums">
                {totalAutomationCount}
              </span>
              <span className="font-label text-label-sm text-text-secondary">
                Workflows created.
              </span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => navigate("analytics")}
            className="h-full text-left bg-card-navy border border-border-subtle rounded-lg p-5 flex flex-col justify-between gap-3 hover:border-electric-cyan transition-colors"
          >
            <header className="w-full flex items-center justify-between gap-2">
              <span className="font-label text-label-md text-text-secondary">Time Saved</span>
              <span className="material-symbols-outlined text-[20px] text-violet" aria-hidden="true">
                schedule
              </span>
            </header>
            <div className="flex flex-col gap-1">
              <span className="font-headline text-headline-lg text-text-primary tabular-nums">
                {(12.4 + Math.max(0, executions.length - 4) * 0.4).toFixed(1)} hrs
              </span>
              <span className="font-label text-label-sm text-text-secondary">
                Estimated productivity gained.
              </span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => navigate("execution-history")}
            className="h-full text-left bg-card-navy border border-border-subtle rounded-lg p-5 flex flex-col justify-between gap-3 hover:border-electric-cyan transition-colors"
          >
            <header className="w-full flex items-center justify-between gap-2">
              <span className="font-label text-label-md text-text-secondary">
                Tasks Executed
              </span>
              <span className="material-symbols-outlined text-[20px] text-electric-cyan" aria-hidden="true">
                check_circle
              </span>
            </header>
            <div className="flex flex-col gap-1">
              <span className="font-headline text-headline-lg text-text-primary tabular-nums">
                {totalExecCount}
              </span>
              <span className="font-label text-label-sm text-text-secondary">
                Total completed tasks.
              </span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => navigate("analytics")}
            className="h-full text-left bg-card-navy border border-border-subtle rounded-lg p-5 flex flex-col justify-between gap-3 hover:border-electric-cyan transition-colors"
          >
            <header className="w-full flex items-center justify-between gap-2">
              <span className="font-label text-label-md text-text-secondary">
                Success Rate
              </span>
              <span className="material-symbols-outlined text-[20px] text-violet" aria-hidden="true">
                trending_up
              </span>
            </header>
            <div className="flex flex-col gap-1">
              <span className="font-headline text-headline-lg text-text-primary tabular-nums">
                {baseSuccessRate}%
              </span>
              <span className="font-label text-label-sm text-text-secondary">
                Successful executions.
              </span>
            </div>
          </button>
        </section>

        {/* AI Quick Prompt Section */}
        <section
          aria-labelledby="quick-prompt-heading"
          className="bg-card-navy border border-border-subtle rounded-lg p-6 flex flex-col gap-4"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex flex-col gap-1">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[20px] text-electric-cyan" aria-hidden="true">
                  auto_awesome
                </span>
                <h2 id="quick-prompt-heading" className="font-title text-title-md text-text-primary">
                  What would you like to automate today?
                </h2>
              </div>
              <p className="font-body text-body-md text-text-secondary">
                Simply describe a repetitive task. AI will create a workflow for you.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 font-label text-label-sm text-neon-cyan">
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                bolt
              </span>
              <span>AI Sparkle Ready</span>
            </span>
          </div>

          <form onSubmit={handleQuickPromptSubmit} className="flex flex-col gap-3">
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,.tsv,.txt"
              className="hidden"
              onChange={handleFileAttach}
            />
            <div className="flex flex-col md:flex-row gap-3">
              <div className="relative flex-1">
                <label htmlFor="dashboard-prompt-input" className="sr-only">
                  Describe a task to automate
                </label>
                <input
                  id="dashboard-prompt-input"
                  type="text"
                  value={promptInput}
                  onChange={(e) => setPromptInput(e.target.value)}
                  placeholder="Example: Clean my spreadsheet, remove duplicates and generate reports..."
                  className="w-full h-12 pl-4 pr-12 rounded bg-deep-navy border border-border-subtle text-body-md text-text-primary placeholder:text-text-secondary focus:border-electric-cyan focus:ring-1 focus:ring-neon-cyan focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  aria-label="Attach file"
                  title="Attach CSV or document"
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded flex items-center justify-center text-text-secondary hover:bg-elevated-navy hover:text-text-primary transition-colors"
                >
                  <span className="material-symbols-outlined text-[19px]" aria-hidden="true">
                    attach_file
                  </span>
                </button>
              </div>
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-2 h-12 px-5 rounded bg-electric-cyan text-accent-foreground hover:bg-neon-cyan hover:shadow-[0_0_24px_rgba(34,211,238,0.28)] transition-all shrink-0 font-label text-label-lg whitespace-nowrap"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  auto_awesome
                </span>
                <span>Generate Workflow</span>
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-label text-label-sm text-text-secondary">Example Prompts:</span>
              {[
                {
                  label: "Student Data Cleanup",
                  prompt: "Clean my student spreadsheet, remove duplicates, and flag missing emails.",
                },
                {
                  label: "Bulk Reminder Messages",
                  prompt: "Generate personalized registration reminders from my CSV list.",
                },
                {
                  label: "Weekly Productivity Report",
                  prompt: "Summarize weekly execution metrics into an executive report.",
                },
              ].map((chip) => (
                <button
                  key={chip.label}
                  type="button"
                  onClick={() => setPromptInput(chip.prompt)}
                  className="px-3 py-1 rounded-full bg-deep-navy border border-border-subtle font-label text-label-sm text-text-secondary hover:bg-elevated-navy hover:text-text-primary hover:border-electric-cyan transition-colors"
                >
                  {chip.label}
                </button>
              ))}
            </div>
          </form>
        </section>

        {/* Quick Actions (4 Cards) */}
        <section aria-labelledby="quick-actions-heading" className="flex flex-col gap-3">
          <h2 id="quick-actions-heading" className="font-title text-title-md text-text-primary">
            Quick Actions
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 items-stretch">
            <button
              type="button"
              onClick={() => navigate("data-cleaner")}
              className="h-full text-left bg-card-navy border border-border-subtle rounded-lg p-5 flex flex-col gap-2 hover:bg-elevated-navy hover:border-electric-cyan transition-colors"
            >
              <div className="w-full flex items-center justify-between">
                <span className="material-symbols-outlined text-[22px] text-electric-cyan" aria-hidden="true">
                  storage
                </span>
                <span className="material-symbols-outlined text-[18px] text-text-secondary" aria-hidden="true">
                  arrow_forward
                </span>
              </div>
              <h3 className="font-title text-title-md text-text-primary">Clean Data</h3>
              <p className="font-body text-body-md text-text-secondary">
                Clean spreadsheets and remove duplicate records.
              </p>
            </button>

            <button
              type="button"
              onClick={() => navigate("message-studio")}
              className="h-full text-left bg-card-navy border border-border-subtle rounded-lg p-5 flex flex-col gap-2 hover:bg-elevated-navy hover:border-electric-cyan transition-colors"
            >
              <div className="w-full flex items-center justify-between">
                <span className="material-symbols-outlined text-[22px] text-violet" aria-hidden="true">
                  chat_bubble
                </span>
                <span className="material-symbols-outlined text-[18px] text-text-secondary" aria-hidden="true">
                  arrow_forward
                </span>
              </div>
              <h3 className="font-title text-title-md text-text-primary">Generate Messages</h3>
              <p className="font-body text-body-md text-text-secondary">
                Create personalized messages in bulk.
              </p>
            </button>

            <button
              type="button"
              onClick={() => navigate("workflow-builder")}
              className="h-full text-left bg-card-navy border border-border-subtle rounded-lg p-5 flex flex-col gap-2 hover:bg-elevated-navy hover:border-electric-cyan transition-colors"
            >
              <div className="w-full flex items-center justify-between">
                <span className="material-symbols-outlined text-[22px] text-electric-indigo" aria-hidden="true">
                  account_tree
                </span>
                <span className="material-symbols-outlined text-[18px] text-text-secondary" aria-hidden="true">
                  arrow_forward
                </span>
              </div>
              <h3 className="font-title text-title-md text-text-primary">Create Workflow</h3>
              <p className="font-body text-body-md text-text-secondary">
                Build reusable automation workflows.
              </p>
            </button>

            <button
              type="button"
              onClick={() => navigate("templates")}
              className="h-full text-left bg-card-navy border border-border-subtle rounded-lg p-5 flex flex-col gap-2 hover:bg-elevated-navy hover:border-electric-cyan transition-colors"
            >
              <div className="w-full flex items-center justify-between">
                <span className="material-symbols-outlined text-[22px] text-electric-cyan" aria-hidden="true">
                  widgets
                </span>
                <span className="material-symbols-outlined text-[18px] text-text-secondary" aria-hidden="true">
                  arrow_forward
                </span>
              </div>
              <h3 className="font-title text-title-md text-text-primary">Browse Templates</h3>
              <p className="font-body text-body-md text-text-secondary">
                Start with ready-made automations.
              </p>
            </button>
          </div>
        </section>

        {/* Bottom Grid: Recent Activity + Recommended Templates */}
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-start">
          {/* Recent Activity (2 cols) */}
          <section aria-labelledby="recent-activity-heading" className="xl:col-span-2 flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-col">
                <h2 id="recent-activity-heading" className="font-title text-title-md text-text-primary">
                  Recent Activity
                </h2>
                <p className="font-label text-label-sm text-text-secondary">
                  Chronological log of recent automation triggers, successes, and failures.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <div
                  role="group"
                  aria-label="Filter recent activity"
                  className="inline-flex items-center gap-1 p-1 rounded-md bg-deep-navy border border-border-subtle"
                >
                  {(
                    [
                      { id: "all", label: "All", count: activityCounts.all },
                      { id: "trigger", label: "Triggers", count: activityCounts.trigger },
                      { id: "success", label: "Success", count: activityCounts.success },
                      { id: "failure", label: "Failed", count: activityCounts.failure },
                    ] as const
                  ).map((tab) => {
                    const active = activityFilter === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setActivityFilter(tab.id)}
                        aria-pressed={active}
                        className={`px-2.5 py-1 rounded font-label text-label-sm whitespace-nowrap shrink-0 transition-colors ${
                          active
                            ? "bg-active-nav text-neon-cyan"
                            : "text-text-secondary hover:text-text-primary"
                        }`}
                      >
                        {tab.label}{" "}
                        <span className="font-mono text-mono-sm tabular-nums opacity-80">
                          ({tab.count})
                        </span>
                      </button>
                    );
                  })}
                </div>
                <button
                  type="button"
                  onClick={() => navigate("execution-history")}
                  className="font-label text-label-md text-electric-cyan hover:text-neon-cyan transition-colors whitespace-nowrap shrink-0"
                >
                  View all →
                </button>
              </div>
            </div>

            <div className="w-full bg-card-navy border border-border-subtle rounded-lg divide-y divide-border-subtle overflow-hidden">
              {filteredActivity.length > 0 ? (
                filteredActivity.slice(0, 6).map((event) => {
                  const meta = eventMeta(event.type);
                  return (
                    <div
                      key={event.id}
                      role="button"
                      tabIndex={0}
                      onClick={() => setSelectedActivity(event)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          setSelectedActivity(event);
                        }
                      }}
                      className="px-4 py-3.5 flex items-center justify-between gap-4 hover:bg-elevated-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-neon-cyan cursor-pointer transition-colors"
                    >
                      <div className="flex items-start gap-3.5 min-w-0">
                        <div
                          className={`w-9 h-9 rounded-md bg-deep-navy border ${meta.borderClass} flex items-center justify-center shrink-0 mt-0.5`}
                        >
                          <span
                            className={`material-symbols-outlined text-[18px] ${meta.textClass}`}
                            aria-hidden="true"
                          >
                            {meta.icon}
                          </span>
                        </div>
                        <div className="flex flex-col gap-0.5 min-w-0">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                            <span className="font-label text-label-lg text-text-primary truncate">
                              {event.automationName}
                            </span>
                            <span className="text-text-muted" aria-hidden="true">
                              ·
                            </span>
                            <span className={`font-label text-label-sm ${meta.textClass}`}>
                              {meta.label}
                            </span>
                            {(event.executionId || event.triggerSource) && (
                              <>
                                <span className="text-text-muted" aria-hidden="true">
                                  ·
                                </span>
                                <span className="font-mono text-mono-sm text-text-secondary">
                                  {event.executionId ?? event.triggerSource}
                                </span>
                              </>
                            )}
                          </div>
                          <p className="font-body text-body-md text-text-secondary truncate">
                            {event.summary}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-4 shrink-0">
                        <div className="hidden sm:flex flex-col items-end">
                          <span className="font-mono text-mono-sm text-text-secondary tabular-nums whitespace-nowrap">
                            {event.timestamp}
                          </span>
                          {event.duration && (
                            <span className="font-mono text-mono-sm text-text-muted tabular-nums whitespace-nowrap">
                              {event.duration}
                            </span>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedActivity(event);
                          }}
                          className="font-label text-label-md text-electric-cyan hover:text-neon-cyan whitespace-nowrap shrink-0"
                        >
                          Details
                        </button>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="px-6 py-10 flex flex-col items-center justify-center gap-3 text-center">
                  <span
                    className="material-symbols-outlined text-[24px] text-text-secondary"
                    aria-hidden="true"
                  >
                    history
                  </span>
                  <div className="flex flex-col gap-1">
                    <p className="font-label text-label-lg text-text-primary">
                      No matching activity events
                    </p>
                    <p className="font-body text-body-md text-text-secondary">
                      No events match the selected filter in your current workspace history.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActivityFilter("all")}
                    className="px-3.5 py-1.5 rounded bg-elevated-navy border border-border-subtle font-label text-label-md text-electric-cyan hover:border-electric-cyan transition-colors"
                  >
                    Show all activity
                  </button>
                </div>
              )}
            </div>
          </section>

          {/* Recommended Templates (1 col) */}
          <section aria-labelledby="recommended-templates-heading" className="xl:col-span-1 flex flex-col gap-3">
            <h2 id="recommended-templates-heading" className="font-title text-title-md text-text-primary">
              Recommended Templates
            </h2>
            <div className="flex flex-col gap-3">
              {templates.slice(0, 3).map((tpl, idx) => {
                const shortBadge = idx === 0 ? "Data" : idx === 1 ? "Comms" : "Reporting";
                const badgeColor =
                  idx === 0
                    ? "text-electric-cyan"
                    : idx === 1
                    ? "text-neon-cyan"
                    : "text-success";
                return (
                  <article
                    key={tpl.id}
                    className="bg-card-navy border border-border-subtle rounded-lg p-4 flex flex-col gap-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-label text-label-lg text-text-primary">{tpl.title}</h3>
                      <span
                        className={`px-2 py-0.5 rounded-full bg-deep-navy border border-border-subtle font-label text-label-sm ${badgeColor}`}
                      >
                        {shortBadge}
                      </span>
                    </div>
                    <p className="font-body text-body-md text-text-secondary">{tpl.description}</p>
                    <div className="pt-1 flex justify-end">
                      <button
                        type="button"
                        onClick={() => loadTemplateToWorkspace(tpl)}
                        className="px-3 py-1.5 rounded bg-elevated-navy border border-border-subtle font-label text-label-md text-text-primary hover:border-electric-cyan transition-colors"
                      >
                        Use Template
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        </div>
      </main>

      {/* Activity Event Details Modal */}
      {selectedActivity && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="detail-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-midnight/80"
          onClick={() => setSelectedActivity(null)}
        >
          <div
            className="w-full max-w-lg bg-elevated-navy border border-border-subtle rounded-lg p-6 flex flex-col gap-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={`w-9 h-9 rounded-md bg-deep-navy border ${
                    eventMeta(selectedActivity.type).borderClass
                  } flex items-center justify-center shrink-0`}
                >
                  <span
                    className={`material-symbols-outlined text-[18px] ${
                      eventMeta(selectedActivity.type).textClass
                    }`}
                    aria-hidden="true"
                  >
                    {eventMeta(selectedActivity.type).icon}
                  </span>
                </div>
                <div className="min-w-0">
                  <h3 id="detail-modal-title" className="font-title text-title-md text-text-primary truncate">
                    {selectedActivity.automationName}
                  </h3>
                  <p className="font-mono text-mono-sm text-text-secondary tabular-nums">
                    <span className={eventMeta(selectedActivity.type).textClass}>
                      {eventMeta(selectedActivity.type).label}
                    </span>{" "}
                    · {selectedActivity.timestamp}
                    {selectedActivity.duration ? ` · ${selectedActivity.duration}` : ""}
                    {selectedActivity.executionId ? ` · ${selectedActivity.executionId}` : ""}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedActivity(null)}
                aria-label="Close modal"
                className="w-8 h-8 rounded flex items-center justify-center text-text-secondary hover:bg-card-navy hover:text-text-primary shrink-0"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  close
                </span>
              </button>
            </div>

            <p className="font-body text-body-md text-text-secondary">
              {selectedActivity.summary}
              {selectedActivity.triggerSource
                ? ` · Source: ${selectedActivity.triggerSource}`
                : ""}
            </p>

            {selectedActivity.originalPrompt && (
              <div className="bg-deep-navy border border-border-subtle rounded-md p-3 flex flex-col gap-1">
                <span className="font-label text-label-sm text-electric-cyan">
                  Workflow Prompt
                </span>
                <p className="font-body text-body-md text-text-secondary">
                  {selectedActivity.originalPrompt}
                </p>
              </div>
            )}

            {selectedActivity.stepLogs && selectedActivity.stepLogs.length > 0 && (
              <div className="bg-deep-navy border border-border-subtle rounded-md p-3 font-mono text-mono-sm flex flex-col gap-1">
                {selectedActivity.stepLogs.map((l, i) => (
                  <span
                    key={i}
                    className={
                      l.status === "error"
                        ? "text-error"
                        : l.status === "warning"
                        ? "text-warning"
                        : "text-success"
                    }
                  >
                    {l.label}
                  </span>
                ))}
              </div>
            )}

            <div className="flex flex-wrap justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  const nextExec = runAutomationByName(
                    selectedActivity.automationName,
                    selectedActivity.originalPrompt
                  );
                  setSelectedActivity(null);
                  showToast(
                    `Triggered "${selectedActivity.automationName}" (${nextExec.id}).`
                  );
                }}
                className="px-4 py-2 rounded bg-card-navy border border-border-subtle font-label text-label-md text-text-primary hover:border-electric-cyan transition-colors"
              >
                Run Again
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelectedActivity(null);
                  navigate("execution-history");
                }}
                className="px-4 py-2 rounded bg-gradient-to-r from-hero-indigo to-electric-indigo font-label text-label-md text-text-primary"
              >
                Open Execution History
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
