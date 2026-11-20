"use client";

import { ArrowLeft, Check, Cloud, CloudOff, LogOut, Mail, RefreshCw, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { signInWith, signInWithEmail, signOut, syncNow, useAccount, type SyncState } from "@/lib/account";
import { accountsEnabled } from "@/lib/supabase";

function GoogleMark() {
  return (
    <svg aria-hidden width="16" height="16" viewBox="0 0 24 24">
      <path fill="#4285F4" d="M23.5 12.27c0-.85-.08-1.67-.22-2.45H12v4.64h6.45a5.52 5.52 0 0 1-2.4 3.62v3h3.88c2.27-2.09 3.57-5.17 3.57-8.81Z" />
      <path fill="#34A853" d="M12 24c3.24 0 5.96-1.07 7.94-2.91l-3.88-3c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.71-4.95H1.29v3.1A12 12 0 0 0 12 24Z" />
      <path fill="#FBBC05" d="M5.29 14.29A7.2 7.2 0 0 1 4.91 12c0-.8.14-1.57.38-2.29v-3.1H1.29A12 12 0 0 0 0 12c0 1.94.46 3.77 1.29 5.39l4-3.1Z" />
      <path fill="#EA4335" d="M12 4.77c1.76 0 3.34.61 4.59 1.8l3.44-3.44A11.5 11.5 0 0 0 12 0 12 12 0 0 0 1.29 6.61l4 3.1C6.23 6.88 8.88 4.77 12 4.77Z" />
    </svg>
  );
}

function GitHubMark() {
  return (
    <svg aria-hidden width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 .3a12 12 0 0 0-3.8 23.38c.6.12.83-.26.83-.57v-2c-3.34.73-4.04-1.6-4.04-1.6-.55-1.4-1.34-1.77-1.34-1.77-1.08-.74.09-.73.09-.73 1.2.09 1.84 1.24 1.84 1.24 1.07 1.83 2.8 1.3 3.49 1 .1-.78.42-1.31.76-1.61-2.67-.3-5.47-1.33-5.47-5.93 0-1.31.47-2.38 1.24-3.22-.13-.3-.54-1.52.12-3.18 0 0 1-.32 3.3 1.23a11.5 11.5 0 0 1 6 0c2.3-1.55 3.3-1.23 3.3-1.23.66 1.66.25 2.88.12 3.18.77.84 1.24 1.91 1.24 3.22 0 4.61-2.81 5.62-5.48 5.92.43.37.82 1.1.82 2.22v3.29c0 .32.22.7.83.58A12 12 0 0 0 12 .3Z" />
    </svg>
  );
}

/** Sign in with an email link, Google or GitHub. */
export function SignInDialog({ onClose }: { onClose: () => void }) {
  const [email, setEmail] = useState("");
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [busy, setBusy] = useState<"email" | "google" | "github" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const field = useRef<HTMLInputElement>(null);
  const providers = useAccount((s) => s.providers);
  const social = providers.google || providers.github;

  useEffect(() => {
    field.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    const to = email.trim();
    if (!to || busy) return;
    setBusy("email");
    setError(null);
    try {
      await signInWithEmail(to);
      setSentTo(to);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn’t send the email. Try again.");
    } finally {
      setBusy(null);
    }
  };

  const provider = async (p: "google" | "github") => {
    setBusy(p);
    setError(null);
    try {
      await signInWith(p); // leaves the page on success
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn’t start sign-in. Try again.");
      setBusy(null);
    }
  };

  const secondary = "tc-press flex h-10 w-full items-center justify-center gap-2 rounded-control bg-paper text-ui shadow-ring hover:bg-ink/[0.03] disabled:opacity-60";

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-scrim p-6" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="signin-title"
        onClick={(e) => e.stopPropagation()}
        className="tc-dialog flex w-[min(400px,100%)] flex-col gap-5 rounded-dialog bg-paper p-6 shadow-dialog"
      >
        <header className="flex items-start justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h2 id="signin-title" className="text-label">
              {sentTo ? "Check your email" : "Sign in to TokenCraft"}
            </h2>
            <p className="text-help text-ink/64">
              {sentTo ? (
                <>
                  We sent a sign-in link to <span className="text-ink">{sentTo}</span>. Open it in this browser and you’re in.
                </>
              ) : (
                "Your systems sync to your account, so they’re on every computer you sign in on. No password needed."
              )}
            </p>
          </div>
          <button onClick={onClose} aria-label="Close" className="tc-press -mr-2 -mt-2 flex size-8 shrink-0 items-center justify-center rounded-chip text-ink/50 hover:bg-ink/[0.05] hover:text-ink">
            <X size={16} />
          </button>
        </header>

        {sentTo ? (
          <button onClick={() => (setSentTo(null), setEmail(""))} className="tc-press flex h-9 items-center gap-1.5 self-start rounded-control px-3 text-ui shadow-ring hover:bg-ink/[0.03]">
            <ArrowLeft size={14} /> Use a different email
          </button>
        ) : (
          <>
            {social && (
              <div className="flex flex-col gap-2">
                {providers.google && (
                  <button className={secondary} disabled={!!busy} onClick={() => void provider("google")}>
                    <GoogleMark /> {busy === "google" ? "Opening Google…" : "Continue with Google"}
                  </button>
                )}
                {providers.github && (
                  <button className={secondary} disabled={!!busy} onClick={() => void provider("github")}>
                    <GitHubMark /> {busy === "github" ? "Opening GitHub…" : "Continue with GitHub"}
                  </button>
                )}
              </div>
            )}

            {social && providers.email && (
              <div className="flex items-center gap-3 text-help text-ink/40" aria-hidden>
                <span className="h-px flex-1 bg-ink/[0.08]" /> or <span className="h-px flex-1 bg-ink/[0.08]" />
              </div>
            )}

            <form onSubmit={send} className="flex flex-col gap-2">
              <label htmlFor="signin-email" className="text-help text-ink/64">
                Email
              </label>
              <input
                ref={field}
                id="signin-email"
                type="email"
                autoComplete="email"
                required
                placeholder="you@studio.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="h-10 rounded-control bg-ink/[0.03] px-3 text-ui shadow-ring outline-none placeholder:text-ink/40 focus:bg-paper"
              />
              <button type="submit" disabled={!!busy || !email.trim()} className="tc-press flex h-10 items-center justify-center gap-2 rounded-control bg-ink text-ui text-paper shadow-primary disabled:opacity-50">
                <Mail size={16} /> {busy === "email" ? "Sending…" : "Email me a sign-in link"}
              </button>
            </form>
          </>
        )}

        {error && (
          <p role="alert" className="text-help text-fail">
            {error}
          </p>
        )}

        {!sentTo && (
          <p className="text-help text-ink/50">
            By continuing you agree to the{" "}
            <a href="/terms" target="_blank" className="text-ink/80 underline decoration-ink/20 underline-offset-2 hover:decoration-ink">
              Terms
            </a>{" "}
            and{" "}
            <a href="/privacy" target="_blank" className="text-ink/80 underline decoration-ink/20 underline-offset-2 hover:decoration-ink">
              Privacy Policy
            </a>
            .
          </p>
        )}
      </div>
    </div>
  );
}

function Initials({ name, size }: { name: string; size: number }) {
  const letters = name
    .split(/[\s@._-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join("");
  return (
    <span className="flex items-center justify-center rounded-full bg-ink text-paper" style={{ width: size, height: size, fontSize: size * 0.4 }}>
      {letters || "?"}
    </span>
  );
}

function syncLabel(sync: string, lastSynced: string | null): string {
  if (sync === "syncing") return "Syncing…";
  if (sync === "offline") return "Offline. Changes are saved here and sync when you’re back.";
  if (lastSynced) return "All systems synced";
  return "Not synced yet";
}

/** Where the user's work is kept, in the same words on every screen. */
export function savedLabel(signedIn: boolean, sync: SyncState): string {
  if (!signedIn) return "Saved in this browser";
  if (sync === "offline") return "Saved in this browser · syncs when you’re back online";
  return "Synced to your account";
}

/**
 * Top-right account control: "Sign in" when signed out, an avatar with a small menu when
 * signed in. Renders nothing when accounts aren't set up on this install.
 */
export function AccountButton() {
  const { ready, user, sync, lastSynced, authError } = useAccount();
  const [signingIn, setSigningIn] = useState(false);
  const [open, setOpen] = useState(false);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  if (!accountsEnabled || !ready) return null;

  if (!user) {
    return (
      <>
        <button onClick={() => setSigningIn(true)} className="tc-press flex h-8 items-center whitespace-nowrap rounded-[10px] px-2.5 text-[14px] tracking-[-0.01em] text-ink shadow-ring hover:bg-ink/[0.03]">
          Sign in
        </button>
        {authError && !signingIn && (
          <span role="alert" className="max-w-[280px] truncate text-help text-fail" title={authError}>
            {authError}
          </span>
        )}
        {signingIn && <SignInDialog onClose={() => setSigningIn(false)} />}
      </>
    );
  }

  const label = user.name ?? user.email ?? "Your account";
  const item = "tc-press flex h-8 w-full items-center gap-2 rounded-[8px] px-2 text-left text-[14px] tracking-[-0.01em] text-ink hover:bg-g-50";

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Account: ${label}. ${syncLabel(sync, lastSynced)}`}
        className="tc-press relative flex size-8 items-center justify-center rounded-full"
      >
        {user.avatar ? (
          // eslint-disable-next-line @next/next/no-img-element -- remote avatar, tiny, no optimisation needed
          <img src={user.avatar} alt="" referrerPolicy="no-referrer" className="size-7 rounded-full shadow-[inset_0_0_0_1px_rgb(0_0_0/0.08)]" />
        ) : (
          <Initials name={label} size={28} />
        )}
        {sync === "offline" && <span aria-hidden className="absolute -bottom-0.5 -right-0.5 size-2.5 rounded-full bg-warn ring-2 ring-[var(--color-raised,#fff)]" />}
      </button>

      {open && (
        <>
          <button aria-hidden tabIndex={-1} className="fixed inset-0 z-20 cursor-default" onClick={() => setOpen(false)} />
          <div role="menu" aria-label="Account" className="tc-menu absolute right-0 top-10 z-30 flex w-64 flex-col rounded-[12px] bg-raised p-1 shadow-dialog" style={{ transformOrigin: "top right" }}>
            <div className="flex flex-col px-2 pb-2 pt-1.5">
              {user.name && <span className="truncate text-[14px] tracking-[-0.01em] text-ink">{user.name}</span>}
              {user.email && <span className="truncate text-[12px] leading-4 text-g-500">{user.email}</span>}
            </div>
            <span aria-hidden className="mx-2 mb-1 h-px bg-g-50" />
            <button role="menuitem" onClick={() => void syncNow()} className={item} title="Check for changes made on your other computers">
              {sync === "offline" ? <CloudOff size={14} className="text-warn" /> : sync === "syncing" ? <RefreshCw size={14} className="animate-spin text-g-500" /> : lastSynced ? <Check size={14} className="text-g-500" /> : <Cloud size={14} className="text-g-500" />}
              <span className="min-w-0 flex-1 text-[13px] leading-4 text-g-600">{syncLabel(sync, lastSynced)}</span>
            </button>
            <button
              role="menuitem"
              disabled={leaving}
              onClick={async () => {
                setLeaving(true);
                await signOut();
                setLeaving(false);
                setOpen(false);
              }}
              className={item}
            >
              <LogOut size={14} className="text-g-500" /> {leaving ? "Signing out…" : "Sign out"}
            </button>
            <p className="px-2 pb-1.5 pt-1 text-[12px] leading-4 text-g-400">Signing out removes your synced systems from this browser. They stay in your account.</p>
          </div>
        </>
      )}
    </div>
  );
}
