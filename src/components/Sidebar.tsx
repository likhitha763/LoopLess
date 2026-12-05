import React from "react";
import { useWorkspace } from "../context/WorkspaceContext";
import type { AppRoute } from "../types/loopless";

interface NavItem {
  route: AppRoute;
  label: string;
  icon: string;
  badge?: number;
}

export const Sidebar: React.FC = () => {
  const {
    activeRoute,
    navigate,
    sidebarOpen,
    setSidebarOpen,
    totalAutomationCount,
    settings,
  } = useWorkspace();

  const initials = settings.fullName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("") || "L";

  const workspaceNav: NavItem[] = [
    { route: "dashboard", label: "Dashboard", icon: "space_dashboard" },
    { route: "ai-assistant", label: "AI Assistant", icon: "auto_awesome" },
    {
      route: "my-automations",
      label: "My Automations",
      icon: "account_tree",
      badge: totalAutomationCount,
    },
    { route: "templates", label: "Templates", icon: "layers" },
    { route: "workflow-builder", label: "Workflow Builder", icon: "hub" },
    { route: "data-cleaner", label: "Data Cleaner", icon: "cleaning_services" },
    { route: "message-studio", label: "Message Studio", icon: "forum" },
  ];

  const insightsNav: NavItem[] = [
    { route: "execution-history", label: "Execution History", icon: "history" },
    { route: "analytics", label: "Analytics", icon: "monitoring" },
  ];

  const preferencesNav: NavItem[] = [
    { route: "settings", label: "Settings", icon: "settings" },
    { route: "help-support", label: "Help & Support", icon: "help" },
  ];

  const renderNavButton = (item: NavItem) => {
    const isActive = activeRoute === item.route;
    return (
      <button
        key={item.route}
        type="button"
        onClick={() => navigate(item.route)}
        aria-current={isActive ? "page" : undefined}
        className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded transition-colors duration-150 text-left ${
          isActive
            ? "bg-active-nav border border-electric-indigo/40 text-neon-cyan shadow-[0_0_24px_rgba(34,211,238,0.10)]"
            : "border border-transparent text-text-secondary hover:bg-card-navy hover:text-text-primary"
        }`}
      >
        <span className="flex items-center gap-3 min-w-0">
          <span
            className={`material-symbols-outlined text-[19px] shrink-0 ${
              isActive ? "text-electric-cyan" : "text-text-secondary"
            }`}
            aria-hidden="true"
          >
            {item.icon}
          </span>
          <span className="font-label text-label-md truncate">{item.label}</span>
        </span>
        {typeof item.badge === "number" && (
          <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-hero-indigo text-indigo-foreground font-label text-label-sm tabular-nums shrink-0">
            {item.badge}
          </span>
        )}
      </button>
    );
  };

  return (
    <>
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 bg-midnight/80 z-30 lg:hidden"
          aria-hidden="true"
        />
      )}
      <aside
        aria-label="Primary Navigation"
        className={`fixed inset-y-0 left-0 z-40 w-[250px] shrink-0 min-h-screen bg-sidebar-navy border-r border-border-subtle flex flex-col justify-between transform transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex flex-col">
          <div className="h-[72px] px-4 flex items-center justify-between border-b border-border-subtle">
            <button
              type="button"
              onClick={() => navigate("dashboard")}
              className="flex items-center gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neon-cyan rounded text-left"
            >
              <div className="w-9 h-9 rounded-md bg-gradient-to-br from-hero-indigo to-electric-indigo border border-electric-cyan/40 flex items-center justify-center shadow-[0_0_24px_rgba(99,102,241,0.20)] shrink-0">
                <span
                  className="material-symbols-outlined text-[20px] text-neon-cyan"
                  style={{ fontVariationSettings: "'FILL' 1" }}
                  aria-hidden="true"
                >
                  bolt
                </span>
              </div>
              <div className="flex flex-col">
                <span className="font-title text-title-md text-text-primary tracking-tight leading-none">
                  LoopLess
                </span>
                <span className="font-label text-[10px] tracking-wider uppercase text-electric-cyan mt-1 leading-none">
                  AI AUTOMATION WORKSPACE
                </span>
              </div>
            </button>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              aria-label="Close navigation"
              className="lg:hidden inline-flex items-center justify-center w-8 h-8 rounded text-text-secondary hover:bg-elevated-navy hover:text-text-primary"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                close
              </span>
            </button>
          </div>

          <nav className="p-3 flex flex-col gap-5 overflow-y-auto" aria-label="Workspace sections">
            <div className="flex flex-col gap-1">
              <span className="px-3 pb-1 font-label text-label-sm uppercase tracking-wider text-text-secondary">
                Workspace
              </span>
              {workspaceNav.map(renderNavButton)}
            </div>

            <div className="flex flex-col gap-1">
              <span className="px-3 pb-1 font-label text-label-sm uppercase tracking-wider text-text-secondary">
                Insights
              </span>
              {insightsNav.map(renderNavButton)}
            </div>

            <div className="flex flex-col gap-1">
              <span className="px-3 pb-1 font-label text-label-sm uppercase tracking-wider text-text-secondary">
                Preferences
              </span>
              {preferencesNav.map(renderNavButton)}
            </div>
          </nav>
        </div>

        <div className="p-3 border-t border-border-subtle">
          <div className="flex items-center justify-between gap-2 p-2 rounded-md bg-deep-navy border border-border-subtle">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-full bg-active-nav border border-electric-indigo/50 flex items-center justify-center shrink-0">
                <span className="font-label text-label-sm text-neon-cyan">{initials}</span>
              </div>
              <div className="flex flex-col min-w-0">
                <span className="font-label text-label-md text-text-primary truncate">
                  {settings.fullName}
                </span>
                <span className="font-label text-label-sm text-text-secondary truncate">
                  {settings.roleTitle}
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => navigate("settings")}
              aria-label="Account settings"
              title="Account settings"
              className="inline-flex items-center justify-center w-8 h-8 rounded text-text-secondary hover:bg-elevated-navy hover:text-text-primary transition-colors shrink-0"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                more_vert
              </span>
            </button>
          </div>
        </div>
      </aside>
    </>
  );
};
