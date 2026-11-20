"use client";

import { ArrowLeft, Check, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useAccount } from "@/lib/account";

/** What the feedback is about. The tag goes in the email subject, so it's easy to sort. */
export const FEEDBACK_TAGS = [
  { id: "bug", label: "Bug" },
  { id: "idea", label: "Suggestion" },
  { id: "confusing", label: "Something’s confusing" },
  { id: "account", label: "Account or sign-in" },
  { id: "export", label: "Exports" },
  { id: "other", label: "Other" },
] as const;
export type FeedbackTag = (typeof FEEDBACK_TAGS)[number]["id"];

const MAX = 4000;

/** Strips anything private from the page address before it's sent along. */
function safePage(): string {
  const { pathname, hash } = window.location;
  const h = hash.replace(/^#\/(view|share|start)\/.*/, "#/$1/[link]");
  return pathname + h;
}

/** The unsent message survives closing the dialog (Escape, a click outside), until it's sent. */
const draft: { tag: FeedbackTag; message: string; email: string } = { tag: "idea", message: "", email: "" };

type State = { kind: "idle" } | { kind: "sending" } | { kind: "sent" } | { kind: "fallback"; mailto: string } | { kind: "error"; message: string };

/**
 * The feedback form: a tag, a message, an optional reply address. Sends through
 * /api/feedback; if email sending isn't set up, it offers the same message in the
 * visitor's own email app instead.
 */
export function FeedbackForm({ onDone, autoFocus = false }: { onDone?: () => void; autoFocus?: boolean }) {
  const user = useAccount((s) => s.user);
  const [tag, setTag] = useState<FeedbackTag>(draft.tag);
  const [message, setMessage] = useState(draft.message);
  const [email, setEmail] = useState(draft.email);
  useEffect(() => {
    Object.assign(draft, { tag, message, email });
  }, [tag, message, email]);
  const [details, setDetails] = useState(true);
  const [trap, setTrap] = useState(""); // filled only by bots
  const [state, setState] = useState<State>({ kind: "idle" });
  const box = useRef<HTMLTextAreaElement>(null);
  const replyTo = email || user?.email || "";

  useEffect(() => {
    if (autoFocus) box.current?.focus();
  }, [autoFocus]);

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim() || state.kind === "sending") return;
    setState({ kind: "sending" });
    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          tag,
          message: message.trim(),
          email: replyTo.trim() || undefined,
          page: details ? safePage() : undefined,
          browser: details ? navigator.userAgent : undefined,
          website: trap,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string; mailto?: string };
      if (res.ok) {
        setState({ kind: "sent" });
        draft.message = "";
      }
      else if (data.mailto) setState({ kind: "fallback", mailto: data.mailto });
      else setState({ kind: "error", message: data.error ?? "Couldn’t send it. Try again in a moment." });
    } catch {
      setState({ kind: "error", message: "You seem to be offline. Try again when you’re connected." });
    }
  };

  if (state.kind === "sent") {
    return (
      <div className="flex flex-col items-start gap-4">
        <span className="flex size-10 items-center justify-center rounded-full bg-pass/10 text-pass">
          <Check size={20} />
        </span>
        <div>
          <p className="text-label">Thanks, it’s sent.</p>
          <p className="mt-1.5 text-ui font-normal text-ink/64">I read every message. {replyTo ? "If it needs a reply, I’ll write back to " + replyTo + "." : ""}</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => (setMessage(""), setState({ kind: "idle" }))} className="tc-press flex h-9 items-center gap-1.5 rounded-control px-3 text-ui shadow-ring hover:bg-ink/[0.03]">
            <ArrowLeft size={14} /> Send another
          </button>
          {onDone && (
            <button onClick={onDone} className="tc-press flex h-9 items-center rounded-control bg-ink px-3 text-ui text-paper shadow-primary">
              Done
            </button>
          )}
        </div>
      </div>
    );
  }

  const field = "w-full rounded-control bg-ink/[0.03] px-3 text-ui shadow-ring outline-none transition-colors duration-150 placeholder:text-ink/40 focus:bg-paper";

  return (
    <form onSubmit={send} className="flex flex-col gap-5">
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-help text-ink/64">What’s it about?</legend>
        <div role="radiogroup" className="flex flex-wrap gap-1.5">
          {FEEDBACK_TAGS.map((t) => (
            <button
              key={t.id}
              type="button"
              role="radio"
              aria-checked={tag === t.id}
              onClick={() => setTag(t.id)}
              className={`tc-press h-8 rounded-full px-3 text-[13px] font-medium transition-colors duration-150 ${
                tag === t.id ? "bg-ink text-paper" : "bg-ink/[0.04] text-ink/72 hover:bg-ink/[0.07] hover:text-ink"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </fieldset>

      <label className="flex flex-col gap-2">
        <span className="flex items-baseline justify-between text-help text-ink/64">
          Your message
          <span className={`tabular-nums ${message.length > MAX * 0.9 ? "text-ink" : "text-ink/40"}`}>{message.length > MAX * 0.75 ? `${message.length}/${MAX}` : ""}</span>
        </span>
        <textarea
          ref={box}
          required
          maxLength={MAX}
          rows={6}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder={tag === "bug" ? "What happened, and what did you expect? Steps to repeat it help a lot." : "Tell me what you think."}
          className={`${field} resize-y py-2.5 leading-[20px]`}
        />
      </label>

      <label className="flex flex-col gap-2">
        <span className="text-help text-ink/64">Email for a reply (optional)</span>
        <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder={user?.email ?? "you@studio.com"} autoComplete="email" className={`${field} h-10`} />
      </label>

      {/* A field only bots fill in; people never see it. */}
      <input type="text" tabIndex={-1} autoComplete="off" aria-hidden value={trap} onChange={(e) => setTrap(e.target.value)} className="absolute -left-[9999px] h-px w-px opacity-0" name="website" />

      <label className="flex cursor-pointer items-start gap-2.5 text-help text-ink/64">
        <input type="checkbox" checked={details} onChange={(e) => setDetails(e.target.checked)} className="mt-0.5 size-4 accent-[var(--color-ink)]" />
        <span>Include the page I’m on and my browser, to help track down problems.</span>
      </label>

      {state.kind === "error" && (
        <p role="alert" className="text-help text-fail">
          {state.message}
        </p>
      )}
      {state.kind === "fallback" && (
        <p role="alert" className="text-help text-ink/72">
          Sending from here isn’t switched on yet.{" "}
          <a href={state.mailto} className="font-medium text-ink underline decoration-ink/30 underline-offset-2">
            Send it from your email app
          </a>{" "}
          instead; your message is already filled in.
        </p>
      )}

      <button
        type="submit"
        disabled={!message.trim() || state.kind === "sending"}
        className="tc-press flex h-10 items-center justify-center rounded-control bg-ink text-ui text-paper shadow-primary disabled:opacity-50"
      >
        {state.kind === "sending" ? "Sending…" : "Send feedback"}
      </button>
    </form>
  );
}

/** The form in a dialog, for the systems page. */
export function FeedbackDialog({ onClose }: { onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-scrim p-6" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="feedback-title"
        onClick={(e) => e.stopPropagation()}
        className="tc-dialog flex max-h-full w-[min(480px,100%)] flex-col gap-5 overflow-auto rounded-dialog bg-paper p-6 shadow-dialog"
      >
        <header className="flex items-start justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h2 id="feedback-title" className="text-label">
              Send feedback
            </h2>
            <p className="text-help text-ink/64">Found a bug or have an idea? It comes straight to me.</p>
          </div>
          <button onClick={onClose} aria-label="Close" className="tc-press -mr-2 -mt-2 flex size-8 shrink-0 items-center justify-center rounded-chip text-ink/50 hover:bg-ink/[0.05] hover:text-ink">
            <X size={16} />
          </button>
        </header>
        <FeedbackForm onDone={onClose} autoFocus />
      </div>
    </div>
  );
}
