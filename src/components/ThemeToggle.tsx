import React from "react";
import { Moon, Sun } from "lucide-react";
import { useWorkspace } from "../context/WorkspaceContext";

export const ThemeToggle: React.FC = () => {
  const { theme, toggleTheme } = useWorkspace();
  const nextTheme = theme === "dark" ? "Light" : "Dark";
  const Icon = theme === "dark" ? Sun : Moon;

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={`Switch to ${nextTheme} Mode`}
      aria-pressed={theme === "light"}
      title={`Switch to ${nextTheme} Mode`}
      className="global-theme-toggle fixed top-4 right-4 z-[60] inline-flex h-10 w-10 items-center justify-center rounded-md border border-border-subtle bg-card-navy text-electric-indigo shadow-lg transition-colors hover:bg-elevated-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric-cyan"
    >
      <Icon size={18} aria-hidden="true" />
    </button>
  );
};
