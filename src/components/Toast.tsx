import React from "react";
import { useWorkspace } from "../context/WorkspaceContext";

export const Toast: React.FC = () => {
  const { toastMessage } = useWorkspace();

  if (!toastMessage) return null;

  return (
    <div aria-live="polite" className="fixed bottom-5 right-5 z-50">
      <div className="flex items-center gap-3 px-4 py-3 rounded-md bg-elevated-navy border border-electric-cyan shadow-[0_0_24px_rgba(34,211,238,0.16)]">
        <span className="material-symbols-outlined text-[20px] text-electric-cyan" aria-hidden="true">
          check_circle
        </span>
        <span className="font-label text-label-md text-text-primary">{toastMessage}</span>
      </div>
    </div>
  );
};
