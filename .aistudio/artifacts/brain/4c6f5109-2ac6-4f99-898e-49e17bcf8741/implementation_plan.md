# Dashboard Chronological Recent Activity Panel

Replace the existing Dashboard execution table with a chronological Recent Activity event feed displaying automation triggers, successes, and failures from a seeded mock history state that automatically stays in sync with new runs across the workspace.

## User Review & Critical Decisions

> [!IMPORTANT]
> All core UX and data-sync preferences were confirmed in Phase 1 and shape the design below. Review the layout and behavior details before proceeding to implementation.

- **Confirmed Decision 1 — Feed Layout**: Replace the existing 4-row Recent Activity table in the Dashboard bottom grid (next to Recommended Templates) with a chronological event feed and segmented status filters.
- **Confirmed Decision 2 — Interactive Controls**: Include segmented filter buttons (`All`, `Triggers`, `Success`, `Failed`), click-to-inspect row details opening a contextual detail dialog, and a `View all →` action to jump to full Execution History.
- **Confirmed Decision 3 — Mock History Synchronization**: Seed a dedicated chronological mock activity history state containing realistic trigger, success, and failure events, and append matching live events whenever any automation is triggered or executed across the workspace.

---

## 1. Overview & Core Concept

- **What It Does**: Gives operators an immediate, chronological stream of what happened in their workspace—showing when automations were triggered (manual, file upload, or schedule), when pipelines succeeded, and when runs failed—without leaving the Dashboard command center.
- **Target Audience / Persona**: Operations leads and non-technical workflow builders monitoring daily data cleanup, reminder generation, and file-routing runs.
- **Key Value**: Surfaces actionable trigger context and failure alerts alongside successes in chronological order, letting users filter by outcome and inspect step-level logs in a single click.

---

## 2. User Experience & Visual Design

### Key User Flows

1. **Initial Dashboard Load**: Users see the Recent Activity panel in the lower two-thirds column (opposite Recommended Templates), populated in reverse-chronological order with seeded mock history items spanning triggers, successes, and failures.
2. **Filter by Event Type**: Clicking `All`, `Triggers`, `Success`, or `Failed` immediately filters the chronological list client-side, showing live item counts and an explicit empty-state message with a reset action if a filter yields zero items.
3. **Inspect Event Details**: Clicking any activity row (or its `Details` button) opens an inspection modal showing the event type, timestamp, automation name, trigger source or outcome summary, step-level logs, and quick actions to open Execution History or re-run the automation.
4. **Live Workspace Sync**: Running or triggering a workflow from AI Assistant, Workflow Builder, Data Cleaner, Message Studio, My Automations, or Execution History prepends new chronological trigger and completion events to the shared mock history state so the Dashboard reflects recent activity immediately upon return.

### Visual Identity & Theme

- **Aesthetic Direction**: High-precision dark workspace telemetry matching LoopLess's existing midnight-indigo command center—clean hairline dividers, crisp typographic hierarchy, and semantic status clarity without noisy pill clutter.
- **Color Palette & Mood**:
  - Primary Canvas: `--color-midnight` (`#0B1020`)
  - Elevated Feed Surface: `--color-card-navy` (`#171F35`) with `--color-border-subtle` (`#29344D`) hairline borders
  - Interactive Filter Surface: `--color-deep-navy` (`#111A2E`) segmented bar with `--color-active-nav` (`#252B55`) and `--color-neon-cyan` (`#67E8F9`) active state
  - Semantic Event Accents (paired with explicit icons and labels):
    - Triggered: `--color-electric-cyan` (`#22D3EE`)
    - Success: `--color-success` (`#34D399`)
    - Failed: `--color-error` (`#FB7185`)
- **Typography & Hierarchy**:
  - Headings & Labels: `Plus Jakarta Sans` (`--font-headline`, `--font-label`)
  - Timestamps, Execution IDs & Durations: `Source Code Pro` (`--font-mono`) with `tabular-nums` alignment
  - Metadata Format: Unboxed inline text separated by middots (`·`) rather than stacked pill badges
- **Component Styling & Layout**:
  - Single-elevation `card-navy` feed container with `divide-y divide-border-subtle` separating chronological rows (`whitespace-nowrap shrink-0` on filter tabs and action buttons).
  - Compact row rhythm (`px-4 py-3.5`) keeping the feed balanced alongside the 3 Recommended Templates cards on desktop (`1440px`).
- **Interactive Feedback & Motion**:
  - Subtle row hover background shift (`hover:bg-elevated-navy`, `150ms` transition), visible `focus-visible:ring-2 focus-visible:ring-neon-cyan` rings, and immediate modal open/close transitions.

---

## 3. Key Product Decisions & Trade-Offs

- **Decision 1 — Dedicated Activity Event Model Linked to Execution State**:
  - *Chosen Approach*: Maintain a dedicated chronological activity feed state seeded with representative triggers, successes, and failures, linked by optional execution reference to the workspace execution history.
  - *Why*: An execution record alone only captures final run status (`Completed`, `Running`, `Failed`, `Pending`), whereas a dedicated activity feed preserves distinct **trigger** events (e.g., CSV upload trigger, manual start) alongside **success** and **failure** outcomes in one chronological timeline.
  - *Alternatives Considered*: Deriving feed rows strictly from the 4 execution records would omit standalone trigger events unless synthesized awkwardly at render time.

- **Decision 2 — Segmented Filter Bar + Hairline Timeline List**:
  - *Chosen Approach*: Replace the 5-column execution table with a compact segmented filter header (`All`, `Triggers`, `Success`, `Failed`) and scannable chronological rows inside one `card-navy` surface.
  - *Why*: Eliminates table horizontal crowding and "cards-within-cards" clutter while keeping each event's type, automation title, summary, timestamp, and inspect action scannable at a glance.
  - *Alternatives Considered*: Keeping the table and adding a second separate feed card below it would create redundant execution lists and unbalance the 2:1 bottom grid next to Recommended Templates.

---

## 4. Technical Architecture & Data Strategy *(Technical Reference)*

### Architecture & Component Diagram

```text
┌──────────────────────────────────────────────────────────────────────┐
│                   Shared Workspace History State                     │
│  ┌───────────────────────────┐   ┌────────────────────────────────┐  │
│  │ Seeded Mock Activity Feed │   │  Live Automation Run Dispatcher │  │
│  │ (triggers/success/failed) │◀──┤  prepends trigger + result     │  │
│  └─────────────┬─────────────┘   └────────────────────────────────┘  │
└────────────────┼─────────────────────────────────────────────────────┘
                 │ chronological events + execution details
                 ▼
┌──────────────────────────────────────────────────────────────────────┐
│                   Dashboard View (Recent Activity)                   │
│  ┌────────────────────────────────────────────────────────────────┐  │
│  │ Header: "Recent Activity"  |  [All] [Triggers] [Success] [Fail]│  │
│  ├────────────────────────────────────────────────────────────────┤  │
│  │ Chronological Event Rows (icon + title + summary + timestamp)  │  │
│  │  • Click row / "Details" ──▶ Activity Detail Modal             │  │
│  │  • Filter mismatch       ──▶ Empty Filter State + Reset Filter │  │
│  │  • "View all →"          ──▶ Navigate to Execution History     │  │
│  └────────────────────────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────────────────────┘
```

### Data Model & State

- **Activity Event Entity**:
  - `id`: Unique event identifier
  - `type`: `"trigger"` | `"success"` | `"failure"`
  - `automationName`: Name of the workflow or tool (e.g., `Student Data Cleanup`, `Bulk Reminder Generator`, `File Organization Workflow`)
  - `summary`: Concise 1-line description of the trigger source, processed record count, or failure cause
  - `timestamp`: Formatted chronological label (e.g., `Dec 04, 09:42`)
  - `duration` (optional): Execution duration for completion/failure events
  - `executionId` (optional): Reference linking to the detailed execution log
  - `triggerSource` (optional): How the automation started (e.g., `CSV Upload`, `Manual Run`, `AI Plan Execution`)
  - `stepLogs` (optional): Ordered diagnostic log entries displayed inside the inspection modal
- **Persistence**: Seeded initial mock activity events stored alongside workspace runs in `localStorage` and reset cleanly when stored history is cleared in Settings.

### Interactive Component & State Mapping

- **Status Filter Buttons (`All`, `Triggers`, `Success`, `Failed`)**: Update local filter state, recomputing visible items and count indicators without mutating underlying history.
- **Chronological List & Empty State**: Renders up to the most recent matching events in chronological order (newest first), or renders a clear empty-filter panel with a `"Show all activity"` reset button when no events match.
- **Event Detail Modal**: Opens on row or `Details` button click, showing full event context, step logs, a `"View Execution History"` navigation button, and a `"Run Again"` action that triggers a fresh automation run and updates the feed live.
