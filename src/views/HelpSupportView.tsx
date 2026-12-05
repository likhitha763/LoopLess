import React, { useMemo, useState } from "react";
import { useWorkspace } from "../context/WorkspaceContext";

const GUIDES = [
  {
    title: "Getting Started",
    description: "Create your first automation in under two minutes.",
    route: "ai-assistant" as const,
  },
  {
    title: "Understanding AI Workflows",
    description: "How natural language prompts become structured nodes.",
    route: "workflow-builder" as const,
  },
  {
    title: "Uploading & Cleaning CSVs",
    description: "Deduplicate, trim, and export clean spreadsheets safely.",
    route: "data-cleaner" as const,
  },
];

const FAQS = [
  {
    question: "How does LoopLess work?",
    answer:
      "Describe a repetitive task in plain language. LoopLess parses it into structured workflow nodes that you can review, customize, and approve before execution.",
    defaultOpen: true,
  },
  {
    question: "Which file formats are supported?",
    answer:
      "CSV, TSV, JSON, and plain text exports are supported across Data Cleaner and Message Studio.",
    defaultOpen: false,
  },
  {
    question: "Can I edit an AI-generated workflow?",
    answer:
      "Yes. Click Edit Workflow on any AI plan to open it in the visual Workflow Builder and adjust nodes, fields, or outputs.",
    defaultOpen: false,
  },
];

export const HelpSupportView: React.FC = () => {
  const { setSidebarOpen, navigate, showToast, settings } = useWorkspace();
  const [searchQuery, setSearchQuery] = useState("");
  const [supportModalOpen, setSupportModalOpen] = useState(false);
  const [ticketSubject, setTicketSubject] = useState("");
  const [ticketMessage, setTicketMessage] = useState("");

  const filteredGuides = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return GUIDES;
    return GUIDES.filter(
      (g) =>
        g.title.toLowerCase().includes(q) || g.description.toLowerCase().includes(q)
    );
  }, [searchQuery]);

  const filteredFaqs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return FAQS;
    return FAQS.filter(
      (f) =>
        f.question.toLowerCase().includes(q) || f.answer.toLowerCase().includes(q)
    );
  }, [searchQuery]);

  const handleTicketSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSupportModalOpen(false);
    setTicketSubject("");
    setTicketMessage("");
    showToast(`Support request queued for ${settings.email}.`);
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
            <h1 className="font-headline text-headline-md text-text-primary truncate">
              Help &amp; Support
            </h1>
            <p className="hidden md:block font-label text-label-sm text-text-secondary truncate">
              Find answers and get the most out of LoopLess.
            </p>
          </div>
        </div>
        <div className="relative w-56 sm:w-72">
          <span
            className="material-symbols-outlined text-[18px] text-text-secondary absolute left-3 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          >
            search
          </span>
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search help articles..."
            className="w-full h-10 pl-9 pr-3 rounded bg-deep-navy border border-border-subtle text-body-md text-text-primary placeholder:text-text-secondary focus:border-electric-cyan focus:outline-none focus-visible:ring-2 focus-visible:ring-neon-cyan"
          />
        </div>
      </header>

      <main className="flex-1 p-5 sm:p-7 lg:p-8 flex flex-col gap-6 max-w-5xl w-full mx-auto">
        {/* Guide Categories */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredGuides.map((guide) => (
            <button
              key={guide.title}
              type="button"
              onClick={() => navigate(guide.route)}
              className="text-left bg-card-navy border border-border-subtle rounded-lg p-5 flex flex-col gap-1.5 hover:border-electric-cyan transition-colors"
            >
              <h2 className="font-title text-title-md text-text-primary">{guide.title}</h2>
              <p className="font-body text-body-md text-text-secondary">{guide.description}</p>
            </button>
          ))}
        </section>

        {/* FAQ Accordion */}
        <section className="bg-card-navy border border-border-subtle rounded-lg p-6 flex flex-col gap-3">
          <h2 className="font-title text-title-md text-text-primary">
            Frequently Asked Questions
          </h2>
          <div className="divide-y divide-border-subtle">
            {filteredFaqs.map((faq) => (
              <details key={faq.question} className="py-3 group" open={faq.defaultOpen}>
                <summary className="cursor-pointer font-label text-label-lg text-text-primary flex items-center justify-between list-none">
                  <span>{faq.question}</span>
                  <span className="material-symbols-outlined text-[18px] text-electric-cyan" aria-hidden="true">
                    expand_more
                  </span>
                </summary>
                <p className="mt-2 font-body text-body-md text-text-secondary">{faq.answer}</p>
              </details>
            ))}
            {filteredFaqs.length === 0 && (
              <p className="py-4 font-body text-body-md text-text-secondary">
                No matching help articles found for &ldquo;{searchQuery}&rdquo;.
              </p>
            )}
          </div>
        </section>

        {/* Support Card */}
        <section className="bg-card-navy border border-electric-indigo/40 rounded-lg p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h2 className="font-title text-title-md text-text-primary">Still need help?</h2>
            <p className="font-body text-body-md text-text-secondary">
              Send us feedback or report an issue.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setSupportModalOpen(true);
              showToast(`Support ticket form opened for ${settings.email}.`);
            }}
            className="px-5 py-2.5 rounded bg-gradient-to-r from-hero-indigo to-electric-indigo font-label text-label-md text-text-primary shrink-0 hover:shadow-[0_0_24px_rgba(99,102,241,0.35)] transition-all"
          >
            Contact Support
          </button>
        </section>
      </main>

      {supportModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="support-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-midnight/80"
          onClick={() => setSupportModalOpen(false)}
        >
          <form
            onSubmit={handleTicketSubmit}
            className="w-full max-w-md bg-elevated-navy border border-border-subtle rounded-lg p-6 flex flex-col gap-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 id="support-modal-title" className="font-title text-title-md text-text-primary">
                Contact LoopLess Support
              </h3>
              <button
                type="button"
                onClick={() => setSupportModalOpen(false)}
                aria-label="Close support dialog"
                className="w-8 h-8 rounded flex items-center justify-center text-text-secondary hover:bg-card-navy hover:text-text-primary"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  close
                </span>
              </button>
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="support-subject" className="font-label text-label-md text-text-secondary">
                Subject
              </label>
              <input
                id="support-subject"
                type="text"
                required
                value={ticketSubject}
                onChange={(e) => setTicketSubject(e.target.value)}
                placeholder="Briefly describe your question..."
                className="h-10 px-3 rounded bg-deep-navy border border-border-subtle text-body-md text-text-primary focus:border-electric-cyan focus:outline-none"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="support-body" className="font-label text-label-md text-text-secondary">
                Details
              </label>
              <textarea
                id="support-body"
                rows={4}
                required
                value={ticketMessage}
                onChange={(e) => setTicketMessage(e.target.value)}
                placeholder="Share steps, CSV schema details, or workflow context..."
                className="p-3 rounded bg-deep-navy border border-border-subtle text-body-md text-text-primary focus:border-electric-cyan focus:outline-none resize-none"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setSupportModalOpen(false)}
                className="px-4 py-2 rounded bg-card-navy border border-border-subtle font-label text-label-md text-text-secondary hover:text-text-primary"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded bg-electric-cyan text-accent-foreground font-label text-label-md hover:bg-neon-cyan"
              >
                Send Feedback
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
