/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { CommandSearchModal } from "./components/CommandSearchModal";
import { Sidebar } from "./components/Sidebar";
import { Toast } from "./components/Toast";
import { ThemeToggle } from "./components/ThemeToggle";
import { WorkspaceProvider, useWorkspace } from "./context/WorkspaceContext";
import { AIAssistantView } from "./views/AIAssistantView";
import { AnalyticsView } from "./views/AnalyticsView";
import { DashboardView } from "./views/DashboardView";
import { DataCleanerView } from "./views/DataCleanerView";
import { ExecutionHistoryView } from "./views/ExecutionHistoryView";
import { HelpSupportView } from "./views/HelpSupportView";
import { MessageStudioView } from "./views/MessageStudioView";
import { MyAutomationsView } from "./views/MyAutomationsView";
import { SettingsView } from "./views/SettingsView";
import { TemplatesView } from "./views/TemplatesView";
import { WorkflowBuilderView } from "./views/WorkflowBuilderView";

const WorkspaceShell: React.FC = () => {
  const { activeRoute, settings } = useWorkspace();

  const renderView = () => {
    switch (activeRoute) {
      case "dashboard":
        return <DashboardView />;
      case "ai-assistant":
        return <AIAssistantView />;
      case "my-automations":
        return <MyAutomationsView />;
      case "templates":
        return <TemplatesView />;
      case "workflow-builder":
        return <WorkflowBuilderView />;
      case "data-cleaner":
        return <DataCleanerView />;
      case "message-studio":
        return <MessageStudioView />;
      case "execution-history":
        return <ExecutionHistoryView />;
      case "analytics":
        return <AnalyticsView />;
      case "settings":
        return <SettingsView />;
      case "help-support":
        return <HelpSupportView />;
      default:
        return <DashboardView />;
    }
  };

  return (
    <div
  className={`min-h-screen flex bg-midnight text-text-primary font-body antialiased selection:bg-electric-indigo selection:text-indigo-foreground ${
    settings.compactTables ? "compact-tables" : ""
      }`}
    >
      <Sidebar />
  <div className="app-content flex-1 min-w-0 flex flex-col">{renderView()}</div>
      <CommandSearchModal />
      <Toast />
  <ThemeToggle />
    </div>
  );
};

export default function App() {
  return (
    <WorkspaceProvider>
      <WorkspaceShell />
    </WorkspaceProvider>
  );
}
