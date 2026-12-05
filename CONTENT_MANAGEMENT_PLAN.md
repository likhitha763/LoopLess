# LoopLess Content Management Plan

## Current State

- React + TypeScript application with one `WorkspaceContext` holding workspace state.
- `WorkspaceContext` persists selected state in `localStorage` under `loopless_workspace_v2`.
- `initialData.ts` provides demo automations, templates, workflow nodes, AI plan, execution history, notifications, and message examples.
- `MyAutomationsView` and `TemplatesView` already support basic search/filter UI, but records are not fully user-managed.
- `WorkflowBuilderView` has local undo/redo and add/remove/edit controls, but workflow persistence is not modeled as independent saved records.
- `DataCleanerView` supports CSV upload, preview, cleaning, undo, and export; reusable cleaning configurations are absent.
- `MessageStudioView` generates local demo messages from seeded records and has no saved template library.
- `ExecutionHistoryView` and `AnalyticsView` currently include fixed/demo metrics; `runAutomationByName` creates synthetic execution details.
- `SettingsView` persists profile/preferences through the shared context. Theme is persisted separately.
- `HelpSupportView` has searchable FAQs and a support form, but submissions are not persistent.
- No dedicated tests were found during initial inventory; existing checks are `npm run lint` and `npm run build`.

## Design and Data Principles

1. Keep static UI labels/navigation separate from mutable records.
2. Keep immutable system examples distinguishable from user-owned records.
3. Use typed entities with stable IDs and ISO timestamps.
4. Centralize versioned local persistence and CRUD operations behind services/context APIs.
5. Treat browser storage as single-browser demo storage, not secure multi-user isolation.
6. Preserve current layouts, theme tokens, dark default, and allowlisted workflow operations.
7. Label estimates; do not present seeded records or simulated operations as real user execution activity.
8. Validate inputs and confirm destructive actions; report storage errors visibly.

## Milestones

### 1. Shared Models and Persistence

- Define common record metadata and distinct user/system ownership.
- Add versioned storage service with schema validation, safe migration from `loopless_workspace_v2`, and explicit storage errors.
- Keep current sample data as seed/demo data and provide a reset-to-examples path.
- Add focused tests for migration, invalid storage, serialization, and CRUD primitives.

### 2. Automations and Templates

- Migrate automations to typed CRUD service operations.
- Add create/edit/duplicate/delete, pause/resume, search/filter, tags, and deletion confirmation.
- Mark built-in templates as system-owned; allow preview/use/duplicate, but not destructive edits.
- Add user template CRUD, favorites, category and step editing, search/filter, and use-as-new-automation.

### 3. Assistant Conversations and Saved Plans

- Store conversations and generated plans independently with timestamps.
- Support new/rename/delete/clear conversations, prompt edits, saved reusable prompts, and editable plan metadata/steps.
- Keep explicit approval before execution and connect only validated workflow operations.

### 4. Workflow Builder

- Persist saved workflows separately from the transient builder draft.
- Support rename/description, add/edit/remove/reorder, save, save-as, duplicate, discard, and validation.
- Reuse existing allowlisted node operations and undo/redo; never evaluate arbitrary generated code.

### 5. Data Cleaner and Message Studio

- Persist reusable cleaning configurations and selected rules/columns, not uploaded file contents.
- Preserve original uploads; support configuration CRUD and preview/undo/export.
- Add user-owned message templates, variables, tone/language/length settings, CSV column mapping, editable generated drafts, and export.
- Keep sending disabled unless a real integration and explicit approval are available.

### 6. Dashboard, Execution History, and Analytics

- Make dashboard layout, shortcuts, widgets, and notes user-managed.
- Derive metrics/activity from actual persisted records; show first-run empty states and label estimates.
- Add execution search/filter/detail/notes/export/delete and eligible rerun behavior.
- Remove fabricated baseline counts from user-facing activity metrics.

### 7. Settings, Help, and Verification

- Add cancel/reset behavior for preferences and persist supported profile/preferences.
- Persist support submissions locally and keep official FAQ content separate from user entries.
- Verify CRUD/persistence/empty states, system-template protections, theme behavior, responsive layouts, and builds.
- Document which sample/demo features remain and the local-storage limitations.

## Expected Touchpoints

- `src/types/loopless.ts` and potentially focused type modules under `src/types/`.
- New `src/services/` persistence and domain services.
- `src/context/WorkspaceContext.tsx` for service-backed state and domain actions.
- `src/data/initialData.ts` for explicit system/demo seed data only.
- `src/views/`: Dashboard, AI Assistant, My Automations, Templates, Workflow Builder, Data Cleaner, Message Studio, Execution History, Analytics, Settings, and Help & Support.
- `src/components/`: reusable form/dialog/empty-state controls where existing patterns can be shared.
- Tests and `README.md` for persistence behavior and demo-user limitations.

## Risks and Dependencies

- The broad scope spans ten pages; migrate one milestone at a time to keep existing interactions stable.
- Existing localStorage state has no schema version and may contain older user data; migration must preserve valid fields and avoid destructive resets.
- Large CSVs should remain transient; localStorage is quota-limited and unsuitable for uploaded files.
- Current simulated execution behavior must be separated from genuine execution records before analytics can claim real activity.
- Authentication and real email/storage integrations are not present; do not imply secure multi-user isolation or real external account connections.
- Avoid adding dependencies unless existing React, TypeScript, and browser APIs are insufficient.
