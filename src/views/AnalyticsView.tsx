import React, { useState } from "react";
import { useWorkspace } from "../context/WorkspaceContext";

type DateRangeKey = "7d" | "30d" | "90d";

const RANGE_METRICS: Record<
  DateRangeKey,
  {
    baseTotal: number;
    delta: string;
    baseSuccess: number;
    partial: number;
    failed: number;
    timeBase: number;
    timeDelta: string;
  }
> = {
  "7d": {
    baseTotal: 50,
    delta: "+11.1% vs prev",
    baseSuccess: 48,
    partial: 1,
    failed: 1,
    timeBase: 4.7,
    timeDelta: "+0.6 hrs vs prev",
  },
  "30d": {
    baseTotal: 200,
    delta: "+18.3% vs prev",
    baseSuccess: 190,
    partial: 6,
    failed: 4,
    timeBase: 18.6,
    timeDelta: "+3.4 hrs vs prev",
  },
  "90d": {
    baseTotal: 580,
    delta: "+24.7% vs prev",
    baseSuccess: 551,
    partial: 18,
    failed: 11,
    timeBase: 54.2,
    timeDelta: "+10.8 hrs vs prev",
  },
};

const LINE_POINTS = [
  { x: 50, y: 108, day: "Mon", tip: "Mon: 22 runs (prev 17)" },
  { x: 120, y: 94, day: "Tue", tip: "Tue: 26 runs (prev 19)" },
  { x: 190, y: 100, day: "Wed", tip: "Wed: 24 runs (prev 18)" },
  { x: 260, y: 72, day: "Thu", tip: "Thu: 31 runs (prev 24)" },
  { x: 330, y: 54, day: "Fri", tip: "Fri: 36 runs (prev 27)" },
  { x: 400, y: 62, day: "Sat", tip: "Sat: 33 runs (prev 25)" },
  { x: 465, y: 38, day: "Sun", tip: "Sun: 28 runs (prev 29)" },
];

const BAR_ITEMS = [
  {
    label: "Week 1",
    x: 75,
    y: 64,
    height: 76,
    targetX: 125,
    targetY: 70,
    targetHeight: 70,
    textX: 108,
    tip: "Week 1: 3.8 hrs saved (38 runs)",
  },
  {
    label: "Week 2",
    x: 180,
    y: 52,
    height: 88,
    targetX: 230,
    targetY: 60,
    targetHeight: 80,
    textX: 213,
    tip: "Week 2: 4.4 hrs saved (46 runs)",
  },
  {
    label: "Week 3",
    x: 285,
    y: 42,
    height: 98,
    targetX: 335,
    targetY: 50,
    targetHeight: 90,
    textX: 318,
    tip: "Week 3: 4.9 hrs saved (54 runs)",
  },
  {
    label: "Week 4",
    x: 390,
    y: 30,
    height: 110,
    targetX: 440,
    targetY: 40,
    targetHeight: 100,
    textX: 423,
    tip: "Week 4: 5.5 hrs saved (62 runs)",
  },
];

export const AnalyticsView: React.FC = () => {
  const { setSidebarOpen, navigate, executions, automations } = useWorkspace();
  const [range, setRange] = useState<DateRangeKey>("30d");
  const [lineTooltip, setLineTooltip] = useState("Hover or tap a point to inspect daily runs");
  const [barTooltip, setBarTooltip] = useState("Hover or tap a bar to inspect weekly hours");

  const extraRuns = Math.max(0, executions.length - 4);
  const current = RANGE_METRICS[range];
  const totalRuns = current.baseTotal + extraRuns;
  const successCount = current.baseSuccess + extraRuns;
  const timeSaved = (current.timeBase + extraRuns * 0.2).toFixed(1);
  const successRateNum = (successCount / Math.max(1, totalRuns)) * 100;
  const successRateStr = `${successRateNum.toFixed(1)}%`;

  const circumference = 314.16;
  const successStroke = (successCount / totalRuns) * circumference;
  const partialStroke = (current.partial / totalRuns) * circumference;
  const failedStroke = (current.failed / totalRuns) * circumference;

  const mostUsedRows = [
    {
      name: automations[0]?.title || "Student Data Cleanup",
      category: "Data Management",
      catColor: "text-electric-cyan",
      runs: 64 + Math.max(0, (automations[0]?.runs ?? 48) - 48),
      success: "98.4%",
      successColor: "text-success",
      saved: "6.2 hrs",
    },
    {
      name: automations[1]?.title || "Bulk Reminder Generator",
      category: "Communication",
      catColor: "text-neon-cyan",
      runs: 48 + Math.max(0, (automations[1]?.runs ?? 31) - 31),
      success: "93.8%",
      successColor: "text-success",
      saved: "4.5 hrs",
    },
    {
      name: automations[2]?.title || "Weekly Report Generator",
      category: "Reporting",
      catColor: "text-text-secondary",
      runs: 36 + Math.max(0, (automations[2]?.runs ?? 19) - 19),
      success: "97.2%",
      successColor: "text-success",
      saved: "3.9 hrs",
    },
    {
      name: "Lead CSV Deduplicator",
      category: "Data Management",
      catColor: "text-electric-cyan",
      runs: 28,
      success: "92.9%",
      successColor: "text-warning",
      saved: "2.4 hrs",
    },
  ];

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
              Automation Analytics
            </h1>
            <p className="hidden md:block font-label text-label-sm text-text-secondary truncate">
              Track execution reliability, time saved, and category performance.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <div
            className="inline-flex items-center gap-1 p-1 rounded-md bg-deep-navy border border-border-subtle"
            role="group"
            aria-label="Date range filter"
          >
            {(
              [
                { id: "7d", label: "Last 7 days" },
                { id: "30d", label: "Last 30 days" },
                { id: "90d", label: "Last 90 days" },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setRange(item.id)}
                className={`px-2.5 py-1 rounded font-label text-label-sm transition-colors ${
                  range === item.id
                    ? "bg-active-nav text-neon-cyan"
                    : "text-text-secondary hover:text-text-primary"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </header>

      <main className="flex-1 p-5 sm:p-7 lg:p-8 flex flex-col gap-6 max-w-[1440px] w-full mx-auto">
        {/* Top 4 Metric Cards */}
        <section
          aria-label="Key metrics"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-stretch"
        >
          <article className="bg-card-navy border border-border-subtle rounded-lg p-5 flex flex-col justify-between gap-2">
            <div className="flex items-center justify-between">
              <span className="font-label text-label-md text-text-secondary">
                Total Executions
              </span>
              <span className="material-symbols-outlined text-[18px] text-electric-indigo" aria-hidden="true">
                bolt
              </span>
            </div>
            <div className="flex flex-col gap-1">
              <span className="font-headline text-headline-lg text-text-primary tabular-nums">
                {totalRuns}
              </span>
              <span className="font-label text-label-sm text-neon-cyan tabular-nums">
                {current.delta}
              </span>
            </div>
          </article>

          <article className="bg-card-navy border border-border-subtle rounded-lg p-5 flex flex-col justify-between gap-2">
            <div className="flex items-center justify-between">
              <span className="font-label text-label-md text-text-secondary">
                Fully Successful
              </span>
              <span className="material-symbols-outlined text-[18px] text-success" aria-hidden="true">
                check_circle
              </span>
            </div>
            <div className="flex flex-col gap-1">
              <span className="font-headline text-headline-lg text-success tabular-nums">
                {successCount}
              </span>
              <span className="font-label text-label-sm text-text-secondary tabular-nums">
                {current.partial} partial · {current.failed} failed
              </span>
            </div>
          </article>

          <article className="bg-card-navy border border-border-subtle rounded-lg p-5 flex flex-col justify-between gap-2">
            <div className="flex items-center justify-between">
              <span className="font-label text-label-md text-text-secondary">
                Estimated Time Saved
              </span>
              <span className="material-symbols-outlined text-[18px] text-electric-cyan" aria-hidden="true">
                schedule
              </span>
            </div>
            <div className="flex flex-col gap-1">
              <span className="font-headline text-headline-lg text-electric-cyan tabular-nums">
                {timeSaved} hrs
              </span>
              <span className="font-label text-label-sm text-neon-cyan tabular-nums">
                {current.timeDelta}
              </span>
            </div>
          </article>

          <article className="bg-card-navy border border-border-subtle rounded-lg p-5 flex flex-col justify-between gap-2">
            <div className="flex items-center justify-between">
              <span className="font-label text-label-md text-text-secondary">Success Rate</span>
              <span className="material-symbols-outlined text-[18px] text-success" aria-hidden="true">
                trending_up
              </span>
            </div>
            <div className="flex flex-col gap-1">
              <span className="font-headline text-headline-lg text-success tabular-nums">
                {successRateStr}
              </span>
              <span className="font-mono text-mono-sm text-text-secondary tabular-nums">
                {successCount} / {totalRuns} runs
              </span>
            </div>
          </article>
        </section>

        {/* 4 Informative Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Chart 1: Daily Automation Activity */}
          <section className="bg-card-navy border border-border-subtle rounded-lg p-5 flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-title text-title-md text-text-primary">
                  Daily Automation Activity
                </h2>
                <p className="font-label text-label-sm text-text-secondary">
                  Executions per day vs. previous period
                </p>
              </div>
              <div className="flex items-center gap-3 font-label text-label-sm">
                <span className="inline-flex items-center gap-1.5 text-neon-cyan">
                  <span className="w-2.5 h-0.5 bg-electric-cyan" aria-hidden="true" />
                  Current
                </span>
                <span className="inline-flex items-center gap-1.5 text-text-secondary">
                  <span className="w-2.5 h-0.5 bg-electric-indigo" aria-hidden="true" />
                  Previous
                </span>
              </div>
            </div>

            <div className="relative">
              <svg
                viewBox="0 0 500 185"
                className="w-full h-48"
                aria-label="Daily Automation Activity Line Chart"
              >
                <text x="8" y="24" fill="var(--foreground-secondary)" fontSize="11" fontFamily="Source Code Pro, monospace">
                  40
                </text>
                <line x1="34" y1="20" x2="480" y2="20" stroke="var(--chart-grid)" strokeWidth="1" strokeDasharray="4 4" />
                <text x="8" y="64" fill="var(--foreground-secondary)" fontSize="11" fontFamily="Source Code Pro, monospace">
                  30
                </text>
                <line x1="34" y1="60" x2="480" y2="60" stroke="var(--chart-grid)" strokeWidth="1" strokeDasharray="4 4" />
                <text x="8" y="104" fill="var(--foreground-secondary)" fontSize="11" fontFamily="Source Code Pro, monospace">
                  20
                </text>
                <line x1="34" y1="100" x2="480" y2="100" stroke="var(--chart-grid)" strokeWidth="1" strokeDasharray="4 4" />
                <text x="8" y="144" fill="var(--foreground-secondary)" fontSize="11" fontFamily="Source Code Pro, monospace">
                  10
                </text>
                <line x1="34" y1="140" x2="480" y2="140" stroke="var(--chart-grid)" strokeWidth="1" />

                <polyline
                  fill="none"
                  stroke="#6366F1"
                  strokeWidth="2"
                  strokeDasharray="5 4"
                  points="50,122 120,114 190,118 260,96 330,88 400,92 465,78"
                />
                <polyline
                  fill="none"
                  stroke="#22D3EE"
                  strokeWidth="2.5"
                  points="50,108 120,94 190,100 260,72 330,54 400,62 465,38"
                />

                {LINE_POINTS.map((pt) => (
                  <g key={pt.day}>
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={5}
                      fill="#22D3EE"
                      stroke="var(--surface)"
                      strokeWidth="1.5"
                      className="cursor-pointer"
                      onMouseEnter={() => setLineTooltip(pt.tip)}
                      onClick={() => setLineTooltip(pt.tip)}
                    />
                    <text
                      x={pt.x}
                      y={168}
                      textAnchor="middle"
                      fill="var(--foreground-secondary)"
                      fontSize="11"
                      fontFamily="Plus Jakarta Sans, sans-serif"
                    >
                      {pt.day}
                    </text>
                  </g>
                ))}
              </svg>
              <div className="mt-1 px-3 py-1.5 rounded bg-deep-navy border border-border-subtle font-mono text-mono-sm text-neon-cyan flex items-center justify-between">
                <span>{lineTooltip}</span>
                <span className="text-text-secondary">Peak: Fri (36 runs)</span>
              </div>
            </div>
          </section>

          {/* Chart 2: Weekly Time Saved */}
          <section className="bg-card-navy border border-border-subtle rounded-lg p-5 flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-title text-title-md text-text-primary">Weekly Time Saved</h2>
                <p className="font-label text-label-sm text-text-secondary">
                  Hours saved per week (Total: {timeSaved} hrs)
                </p>
              </div>
              <div className="flex items-center gap-3 font-label text-label-sm">
                <span className="inline-flex items-center gap-1.5 text-neon-cyan">
                  <span className="w-2.5 h-2.5 rounded-sm bg-electric-cyan" aria-hidden="true" />
                  Hours
                </span>
                <span className="inline-flex items-center gap-1.5 text-text-secondary">
                  <span className="w-2.5 h-2.5 rounded-sm bg-violet" aria-hidden="true" />
                  Target
                </span>
              </div>
            </div>

            <div className="relative">
              <svg
                viewBox="0 0 500 185"
                className="w-full h-48"
                aria-label="Weekly Time Saved Bar Chart"
              >
                <text x="8" y="24" fill="var(--foreground-secondary)" fontSize="11" fontFamily="Source Code Pro, monospace">
                  6h
                </text>
                <line x1="34" y1="20" x2="480" y2="20" stroke="var(--chart-grid)" strokeWidth="1" strokeDasharray="4 4" />
                <text x="8" y="64" fill="var(--foreground-secondary)" fontSize="11" fontFamily="Source Code Pro, monospace">
                  4h
                </text>
                <line x1="34" y1="60" x2="480" y2="60" stroke="var(--chart-grid)" strokeWidth="1" strokeDasharray="4 4" />
                <text x="8" y="104" fill="var(--foreground-secondary)" fontSize="11" fontFamily="Source Code Pro, monospace">
                  2h
                </text>
                <line x1="34" y1="100" x2="480" y2="100" stroke="var(--chart-grid)" strokeWidth="1" strokeDasharray="4 4" />
                <text x="8" y="144" fill="var(--foreground-secondary)" fontSize="11" fontFamily="Source Code Pro, monospace">
                  0h
                </text>
                <line x1="34" y1="140" x2="480" y2="140" stroke="var(--chart-grid)" strokeWidth="1" />

                {BAR_ITEMS.map((b) => (
                  <g key={b.label}>
                    <rect
                      x={b.x}
                      y={b.y}
                      width={44}
                      height={b.height}
                      rx={6}
                      fill="#22D3EE"
                      className="cursor-pointer"
                      onMouseEnter={() => setBarTooltip(b.tip)}
                      onClick={() => setBarTooltip(b.tip)}
                    />
                    <rect
                      x={b.targetX}
                      y={b.targetY}
                      width={20}
                      height={b.targetHeight}
                      rx={4}
                      fill="#8B5CF6"
                      opacity={0.75}
                    />
                    <text
                      x={b.textX}
                      y={168}
                      textAnchor="middle"
                      fill="var(--foreground-secondary)"
                      fontSize="11"
                      fontFamily="Plus Jakarta Sans, sans-serif"
                    >
                      {b.label}
                    </text>
                  </g>
                ))}
              </svg>
              <div className="mt-1 px-3 py-1.5 rounded bg-deep-navy border border-border-subtle font-mono text-mono-sm text-neon-cyan flex items-center justify-between">
                <span>{barTooltip}</span>
                <span className="text-text-secondary">Sum: {timeSaved} hrs</span>
              </div>
            </div>
          </section>

          {/* Chart 3: Execution Status Breakdown */}
          <section className="bg-card-navy border border-border-subtle rounded-lg p-5 flex flex-col justify-between gap-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-title text-title-md text-text-primary">
                  Execution Status Breakdown
                </h2>
                <p className="font-label text-label-sm text-text-secondary">
                  {totalRuns} total runs in selected range
                </p>
              </div>
              <span className="font-mono text-mono-sm text-success tabular-nums">
                {successRateStr} clean
              </span>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-between gap-6">
              <div className="flex flex-col gap-3 w-full sm:w-auto">
                <div className="flex items-center justify-between gap-6 px-3 py-2 rounded bg-deep-navy border border-border-subtle">
                  <span className="inline-flex items-center gap-2 font-label text-label-md text-success">
                    <span className="w-2.5 h-2.5 rounded-full bg-success" aria-hidden="true" />
                    Fully Successful
                  </span>
                  <span className="font-mono text-mono-sm text-text-primary tabular-nums">
                    {successCount} ({successRateStr})
                  </span>
                </div>
                <div className="flex items-center justify-between gap-6 px-3 py-2 rounded bg-deep-navy border border-border-subtle">
                  <span className="inline-flex items-center gap-2 font-label text-label-md text-warning">
                    <span className="w-2.5 h-2.5 rounded-full bg-warning" aria-hidden="true" />
                    Partial
                  </span>
                  <span className="font-mono text-mono-sm text-text-primary tabular-nums">
                    {current.partial} ({((current.partial / totalRuns) * 100).toFixed(1)}%)
                  </span>
                </div>
                <div className="flex items-center justify-between gap-6 px-3 py-2 rounded bg-deep-navy border border-border-subtle">
                  <span className="inline-flex items-center gap-2 font-label text-label-md text-error">
                    <span className="w-2.5 h-2.5 rounded-full bg-error" aria-hidden="true" />
                    Failed
                  </span>
                  <span className="font-mono text-mono-sm text-text-primary tabular-nums">
                    {current.failed} ({((current.failed / totalRuns) * 100).toFixed(1)}%)
                  </span>
                </div>
              </div>

              <svg
                viewBox="0 0 140 140"
                className="w-36 h-36 shrink-0"
                aria-label="Execution Status Breakdown Donut Chart"
              >
                <circle cx="70" cy="70" r="50" fill="none" stroke="var(--chart-grid)" strokeWidth="14" />
                <circle
                  cx="70"
                  cy="70"
                  r="50"
                  fill="none"
                  stroke="#34D399"
                  strokeWidth="14"
                  strokeDasharray={`${successStroke} ${circumference}`}
                  transform="rotate(-90 70 70)"
                />
                <circle
                  cx="70"
                  cy="70"
                  r="50"
                  fill="none"
                  stroke="#FBBF24"
                  strokeWidth="14"
                  strokeDasharray={`${partialStroke} ${circumference}`}
                  transform={`rotate(${(successCount / totalRuns) * 360 - 90} 70 70)`}
                />
                <circle
                  cx="70"
                  cy="70"
                  r="50"
                  fill="none"
                  stroke="#FB7185"
                  strokeWidth="14"
                  strokeDasharray={`${failedStroke} ${circumference}`}
                  transform={`rotate(${((successCount + current.partial) / totalRuns) * 360 - 90} 70 70)`}
                />
                <text
                  x="70"
                  y="68"
                  textAnchor="middle"
                  fill="var(--foreground)"
                  fontSize="19"
                  fontWeight="700"
                  fontFamily="Plus Jakarta Sans, sans-serif"
                >
                  {successRateStr}
                </text>
                <text
                  x="70"
                  y="85"
                  textAnchor="middle"
                  fill="var(--foreground-secondary)"
                  fontSize="11"
                  fontFamily="Source Code Pro, monospace"
                >
                  {successCount} / {totalRuns}
                </text>
              </svg>
            </div>
          </section>

          {/* Chart 4: Automation Category Distribution */}
          <section className="bg-card-navy border border-border-subtle rounded-lg p-5 flex flex-col justify-between gap-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-title text-title-md text-text-primary">
                  Automation Category Distribution
                </h2>
                <p className="font-label text-label-sm text-text-secondary">
                  Share of {totalRuns} executions by category
                </p>
              </div>
              <span className="font-mono text-mono-sm text-neon-cyan tabular-nums">100%</span>
            </div>

            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between font-label text-label-md">
                  <span className="text-text-primary">Data Management</span>
                  <span className="font-mono text-mono-sm text-electric-cyan tabular-nums">
                    {Math.round(totalRuns * 0.46)} runs · 46%
                  </span>
                </div>
                <div className="w-full h-3 rounded-full bg-deep-navy border border-border-subtle overflow-hidden">
                  <div className="h-full rounded-full bg-electric-cyan" style={{ width: "46%" }} />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between font-label text-label-md">
                  <span className="text-text-primary">Communication &amp; Reminders</span>
                  <span className="font-mono text-mono-sm text-neon-cyan tabular-nums">
                    {Math.round(totalRuns * 0.3)} runs · 30%
                  </span>
                </div>
                <div className="w-full h-3 rounded-full bg-deep-navy border border-border-subtle overflow-hidden">
                  <div className="h-full rounded-full bg-violet" style={{ width: "30%" }} />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between font-label text-label-md">
                  <span className="text-text-primary">Reporting &amp; Productivity</span>
                  <span className="font-mono text-mono-sm text-text-primary tabular-nums">
                    {Math.round(totalRuns * 0.24)} runs · 24%
                  </span>
                </div>
                <div className="w-full h-3 rounded-full bg-deep-navy border border-border-subtle overflow-hidden">
                  <div
                    className="h-full rounded-full bg-electric-indigo"
                    style={{ width: "24%" }}
                  />
                </div>
              </div>
            </div>
          </section>
        </div>

        {/* Bottom Row: Most Used Automations + Recent Productivity Improvements */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          <section className="xl:col-span-7 bg-card-navy border border-border-subtle rounded-lg overflow-hidden">
            <div className="px-5 py-4 border-b border-border-subtle flex items-center justify-between">
              <h2 className="font-title text-title-md text-text-primary">
                Most Used Automations
              </h2>
              <button
                type="button"
                onClick={() => navigate("my-automations")}
                className="font-label text-label-sm text-neon-cyan hover:underline"
              >
                View all
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead className="bg-deep-navy border-b border-border-subtle">
                  <tr>
                    <th className="px-4 py-2.5 font-label text-label-sm uppercase tracking-wider text-text-secondary">
                      Automation
                    </th>
                    <th className="px-4 py-2.5 font-label text-label-sm uppercase tracking-wider text-text-secondary">
                      Category
                    </th>
                    <th className="px-4 py-2.5 font-label text-label-sm uppercase tracking-wider text-text-secondary">
                      Runs
                    </th>
                    <th className="px-4 py-2.5 font-label text-label-sm uppercase tracking-wider text-text-secondary">
                      Success
                    </th>
                    <th className="px-4 py-2.5 font-label text-label-sm uppercase tracking-wider text-text-secondary">
                      Saved
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle font-body text-body-md">
                  {mostUsedRows.map((row) => (
                    <tr key={row.name} className="hover:bg-elevated-navy transition-colors">
                      <td className="px-4 py-3 font-label text-label-md text-text-primary">
                        {row.name}
                      </td>
                      <td className={`px-4 py-3 ${row.catColor}`}>{row.category}</td>
                      <td className="px-4 py-3 font-mono text-mono-sm text-text-primary tabular-nums">
                        {row.runs}
                      </td>
                      <td className={`px-4 py-3 font-mono text-mono-sm tabular-nums ${row.successColor}`}>
                        {row.success}
                      </td>
                      <td className="px-4 py-3 font-mono text-mono-sm text-text-secondary tabular-nums">
                        {row.saved}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="xl:col-span-5 bg-card-navy border border-border-subtle rounded-lg p-5 flex flex-col gap-4">
            <div className="flex items-center justify-between pb-3 border-b border-border-subtle">
              <h2 className="font-title text-title-md text-text-primary">
                Recent Productivity Improvements
              </h2>
              <span className="font-mono text-mono-sm text-neon-cyan">Last {range}</span>
            </div>

            <div className="flex flex-col gap-3">
              <article className="bg-deep-navy border border-border-subtle rounded-lg p-3.5 flex items-start justify-between gap-3">
                <div className="flex flex-col gap-1">
                  <span className="font-label text-label-md text-text-primary">
                    Email exception routing
                  </span>
                  <p className="font-body text-body-md text-text-secondary">
                    Isolated 7 incomplete records before reminder generation.
                  </p>
                </div>
                <span className="shrink-0 px-2.5 py-1 rounded-full bg-card-navy border border-electric-cyan/40 font-mono text-mono-sm text-neon-cyan tabular-nums">
                  -100% bounce
                </span>
              </article>

              <article className="bg-deep-navy border border-border-subtle rounded-lg p-3.5 flex items-start justify-between gap-3">
                <div className="flex flex-col gap-1">
                  <span className="font-label text-label-md text-text-primary">
                    Batch CSV deduplication
                  </span>
                  <p className="font-body text-body-md text-text-secondary">
                    Cut average cleanup duration from 4.8s down to 1.6s.
                  </p>
                </div>
                <span className="shrink-0 px-2.5 py-1 rounded-full bg-card-navy border border-border-subtle font-mono text-mono-sm text-electric-cyan tabular-nums">
                  -66% runtime
                </span>
              </article>

              <article className="bg-deep-navy border border-border-subtle rounded-lg p-3.5 flex items-start justify-between gap-3">
                <div className="flex flex-col gap-1">
                  <span className="font-label text-label-md text-text-primary">
                    Automated weekly reporting
                  </span>
                  <p className="font-body text-body-md text-text-secondary">
                    Replaced manual spreadsheet aggregation across 4 teams.
                  </p>
                </div>
                <span className="shrink-0 px-2.5 py-1 rounded-full bg-card-navy border border-border-subtle font-mono text-mono-sm text-neon-cyan tabular-nums">
                  +3.9 hrs saved
                </span>
              </article>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
};
