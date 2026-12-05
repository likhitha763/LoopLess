import React, { useState } from "react";
import { useWorkspace } from "../context/WorkspaceContext";

const SECTIONS = [
  { id: "profile", label: "Profile" },
  { id: "appearance", label: "Appearance" },
  { id: "ai-prefs", label: "AI Preferences" },
  { id: "privacy", label: "Data & Privacy" },
  { id: "integrations", label: "Integrations" },
  { id: "notifications", label: "Notifications" },
  { id: "security", label: "Security" },
] as const;

type SettingsSection = (typeof SECTIONS)[number]["id"];

export const SettingsView: React.FC = () => {
  const {
    setSidebarOpen,
    showToast,
    settings,
    updateSettings,
    integrations,
    toggleIntegration,
    notifications,
    markAllNotificationsRead,
    clearStoredHistory,
  } = useWorkspace();

  const [activeNav, setActiveNav] = useState<SettingsSection>("profile");
  const [fullName, setFullName] = useState(settings.fullName);
  const [email, setEmail] = useState(settings.email);
  const [roleTitle, setRoleTitle] = useState(settings.roleTitle);

  const handleSave = () => {
    const trimmedName = fullName.trim();
    const trimmedEmail = email.trim();
    const trimmedRoleTitle = roleTitle.trim();
    if (!trimmedName || !trimmedEmail || !trimmedRoleTitle) {
      showToast("Name, email, and role are required.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      showToast("Enter a valid email address.");
      return;
    }

    updateSettings({
      fullName: trimmedName,
      email: trimmedEmail,
      roleTitle: trimmedRoleTitle,
    });
    showToast("Workspace settings saved.");
  };

  const renderSection = () => {
    switch (activeNav) {
      case "profile":
        return (
          <section className="bg-card-navy border border-border-subtle rounded-lg p-5 flex flex-col gap-4">
            <div>
              <h2 className="font-title text-title-md text-text-primary">Profile</h2>
              <p className="mt-1 font-body text-body-md text-text-secondary">
                Update the details shown in your LoopLess workspace.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="full-name" className="font-label text-label-md text-text-secondary">
                  Full Name
                </label>
                <input
                  id="full-name"
                  type="text"
                  autoComplete="name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="h-10 px-3 rounded bg-deep-navy border border-border-subtle text-body-md text-text-primary focus:border-electric-cyan focus:outline-none"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="email-addr" className="font-label text-label-md text-text-secondary">
                  Email Address
                </label>
                <input
                  id="email-addr"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="h-10 px-3 rounded bg-deep-navy border border-border-subtle text-body-md text-text-primary focus:border-electric-cyan focus:outline-none"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="role-title" className="font-label text-label-md text-text-secondary">
                  Role
                </label>
                <input
                  id="role-title"
                  type="text"
                  value={roleTitle}
                  onChange={(e) => setRoleTitle(e.target.value)}
                  className="h-10 px-3 rounded bg-deep-navy border border-border-subtle text-body-md text-text-primary focus:border-electric-cyan focus:outline-none"
                />
              </div>
            </div>
          </section>
        );
      case "appearance":
        return (
          <section className="bg-card-navy border border-border-subtle rounded-lg p-5 flex flex-col gap-4">
            <div>
              <h2 className="font-title text-title-md text-text-primary">Appearance</h2>
              <p className="mt-1 font-body text-body-md text-text-secondary">
                Adjust how dense data tables appear across the workspace.
              </p>
            </div>
            <label className="flex items-center justify-between gap-4 p-4 rounded-md bg-deep-navy border border-border-subtle cursor-pointer">
              <span>
                <span className="block font-label text-label-md text-text-primary">
                  Compact tables
                </span>
                <span className="block mt-1 font-body text-body-md text-text-secondary">
                  Reduce table cell spacing to show more rows at once.
                </span>
              </span>
              <input
                type="checkbox"
                checked={settings.compactTables}
                onChange={(e) => updateSettings({ compactTables: e.target.checked })}
                className="rounded bg-card-navy border-border-subtle text-electric-cyan focus:ring-neon-cyan"
              />
            </label>
          </section>
        );
      case "ai-prefs":
        return (
          <section className="bg-card-navy border border-border-subtle rounded-lg p-5 flex flex-col gap-4">
            <div>
              <h2 className="font-title text-title-md text-text-primary">AI Preferences</h2>
              <p className="mt-1 font-body text-body-md text-text-secondary">
                Choose how AI-generated workflows handle actions that affect other people.
              </p>
            </div>
            <p className="font-body text-body-md text-text-secondary">
              Connected provider: LoopLess Managed AI. Provider and API credentials are managed
              by the workspace and are not exposed in the browser.
            </p>
            <label className="flex items-center justify-between gap-4 p-4 rounded-md bg-deep-navy border border-border-subtle cursor-pointer">
              <span>
                <span className="block font-label text-label-md text-text-primary">
                  Require human approval before outbound sends
                </span>
                <span className="block mt-1 font-body text-body-md text-text-secondary">
                  Keep outbound messages pending review before they are sent.
                </span>
              </span>
              <input
                type="checkbox"
                checked={settings.humanApprovalRequired}
                onChange={(e) => updateSettings({ humanApprovalRequired: e.target.checked })}
                className="rounded bg-card-navy border-border-subtle text-electric-cyan focus:ring-neon-cyan"
              />
            </label>
          </section>
        );
      case "privacy":
        return (
          <section className="bg-card-navy border border-border-subtle rounded-lg p-5 flex flex-col gap-4">
            <div>
              <h2 className="font-title text-title-md text-text-primary">Data &amp; Privacy</h2>
              <p className="mt-1 font-body text-body-md text-text-secondary">
                Workspace data is stored in this browser. Uploaded CSV files are processed in your
                workspace session.
              </p>
            </div>
            <div className="rounded-md bg-deep-navy border border-border-subtle p-4">
              <h3 className="font-label text-label-md text-text-primary">Stored workspace history</h3>
              <p className="mt-1 font-body text-body-md text-text-secondary">
                Reset saved workflows, execution history, and demo data to their defaults.
                Your profile, preferences, and integration statuses are retained.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                if (window.confirm("Reset workflow and execution history to the default sample data?")) {
                  clearStoredHistory();
                }
              }}
              className="self-start px-3.5 py-2 rounded bg-elevated-navy border border-border-subtle font-label text-label-md text-error hover:border-error transition-colors"
            >
              Clear Stored History
            </button>
          </section>
        );
      case "integrations":
        return (
          <section className="bg-card-navy border border-border-subtle rounded-lg p-5 flex flex-col gap-4">
            <div>
              <h2 className="font-title text-title-md text-text-primary">Integrations</h2>
              <p className="mt-1 font-body text-body-md text-text-secondary">
                Manage the connection status used by this workspace.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {integrations.map((intItem) => {
                const isComingSoon = intItem.status === "Coming Soon";
                const statusColor =
                  intItem.status === "Connected"
                    ? "text-success"
                    : intItem.status === "Coming Soon"
                    ? "text-electric-cyan"
                    : "text-text-secondary";
                return (
                  <button
                    key={intItem.id}
                    type="button"
                    disabled={isComingSoon}
                    onClick={() => toggleIntegration(intItem.id)}
                    aria-label={`${intItem.status === "Connected" ? "Disconnect" : "Connect"} ${intItem.name}`}
                    className="bg-deep-navy border border-border-subtle rounded-md p-4 flex items-center justify-between gap-3 hover:border-electric-cyan/50 transition-colors disabled:opacity-75 disabled:cursor-default text-left"
                  >
                    <span className="font-label text-label-lg text-text-primary">
                      {intItem.name}
                    </span>
                    <span
                      className={`px-2.5 py-1 rounded-full bg-card-navy border border-border-subtle font-label text-label-sm ${statusColor}`}
                    >
                      {intItem.status}
                    </span>
                  </button>
                );
              })}
            </div>
            <p className="font-body text-body-md text-text-secondary">
              Connection status is stored in this browser. External account authorization is not
              configured in this workspace.
            </p>
          </section>
        );
      case "notifications":
        return (
          <section className="bg-card-navy border border-border-subtle rounded-lg p-5 flex flex-col gap-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-title text-title-md text-text-primary">Notifications</h2>
                <p className="mt-1 font-body text-body-md text-text-secondary">
                  Choose which workflow events should send email alerts.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  markAllNotificationsRead();
                  showToast("Marked all notifications as read.");
                }}
                disabled={!notifications.some((notification) => notification.unread)}
                className="px-3 py-2 rounded bg-elevated-navy border border-border-subtle font-label text-label-sm text-text-primary hover:border-electric-cyan disabled:opacity-50 disabled:cursor-default"
              >
                Mark all as read
              </button>
            </div>
            <label className="flex items-center justify-between gap-4 p-4 rounded-md bg-deep-navy border border-border-subtle cursor-pointer">
              <span>
                <span className="block font-label text-label-md text-text-primary">
                  Email alerts for failed workflow runs
                </span>
                <span className="block mt-1 font-body text-body-md text-text-secondary">
                  Receive an email notification when a workflow run fails.
                </span>
              </span>
              <input
                type="checkbox"
                checked={settings.emailNotifications}
                onChange={(e) => updateSettings({ emailNotifications: e.target.checked })}
                className="rounded bg-card-navy border-border-subtle text-electric-cyan focus:ring-neon-cyan"
              />
            </label>
            <div className="flex flex-col gap-2">
              <h3 className="font-label text-label-md text-text-primary">Recent notifications</h3>
              {notifications.length === 0 ? (
                <p className="font-body text-body-md text-text-secondary">No notifications yet.</p>
              ) : (
                notifications.map((notification) => (
                  <div
                    key={notification.id}
                    className="flex items-start justify-between gap-3 rounded-md bg-deep-navy border border-border-subtle p-3"
                  >
                    <div>
                      <p className="font-label text-label-md text-text-primary">
                        {notification.title}
                      </p>
                      <p className="mt-1 font-body text-body-md text-text-secondary">
                        {notification.detail}
                      </p>
                    </div>
                    <span className="shrink-0 font-label text-label-sm text-text-secondary">
                      {notification.unread ? "Unread" : notification.time}
                    </span>
                  </div>
                ))
              )}
            </div>
          </section>
        );
      case "security":
        return (
          <section className="bg-card-navy border border-border-subtle rounded-lg p-5 flex flex-col gap-4">
            <div>
              <h2 className="font-title text-title-md text-text-primary">Security</h2>
              <p className="mt-1 font-body text-body-md text-text-secondary">
                Review the security preferences for this workspace.
              </p>
            </div>
            <label className="flex items-center justify-between gap-4 p-4 rounded-md bg-deep-navy border border-border-subtle cursor-pointer">
              <span>
                <span className="block font-label text-label-md text-text-primary">
                  Two-factor authentication
                </span>
                <span className="block mt-1 font-body text-body-md text-text-secondary">
                  Save your preferred two-factor authentication status.
                </span>
              </span>
              <input
                type="checkbox"
                checked={settings.twoFactorEnabled}
                onChange={(e) => updateSettings({ twoFactorEnabled: e.target.checked })}
                className="rounded bg-card-navy border-border-subtle text-electric-cyan focus:ring-neon-cyan"
              />
            </label>
            <p className="font-body text-body-md text-text-secondary">
              Authentication is not connected to an identity provider in this workspace demo.
            </p>
          </section>
        );
    }
  };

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
            <h1 className="font-headline text-headline-md text-text-primary truncate">Settings</h1>
            <p className="hidden md:block font-label text-label-sm text-text-secondary truncate">
              Manage your LoopLess workspace.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleSave}
          className="px-4 py-2 rounded bg-gradient-to-r from-hero-indigo to-electric-indigo font-label text-label-md text-text-primary hover:shadow-[0_0_24px_rgba(99,102,241,0.35)] transition-all"
        >
          Save Changes
        </button>
      </header>

      <main className="flex-1 p-5 sm:p-7 lg:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 max-w-[1440px] w-full mx-auto items-start">
        <nav
          className="lg:col-span-3 bg-card-navy border border-border-subtle rounded-lg p-3 flex flex-col gap-1"
          aria-label="Settings sections"
        >
          {SECTIONS.map((section) => {
            const isActive = activeNav === section.id;
            return (
              <button
                key={section.id}
                type="button"
                onClick={() => setActiveNav(section.id)}
                aria-current={isActive ? "page" : undefined}
                className={`w-full text-left px-3 py-2 rounded font-label text-label-md transition-colors ${
                  isActive
                    ? "bg-active-nav text-neon-cyan"
                    : "text-text-secondary hover:bg-elevated-navy hover:text-text-primary"
                }`}
              >
                {section.label}
              </button>
            );
          })}
        </nav>

        <div className="lg:col-span-9 min-w-0">{renderSection()}</div>
      </main>
    </div>
  );
};
