"use client";

import { extractFromPixels, generateNeutralRamp, IMPORT_ACCEPT, importKindLabel, importTokenFile, STATE_NAMES, type Extraction, type Finding, type SystemConfig } from "@tokencraft/core";
import { ArrowLeft, Braces, Check, Globe, ImageIcon, Loader2, Upload, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { startSystem } from "@/lib/new-system";
import { useGoogleFonts } from "@/lib/use-system";
import { previewStack, standInOf, useFontAvailable } from "@/lib/font-check";

type Source = "site" | "image" | "file";
interface Result {
  name: string;
  source: string;
  extraction: Extraction;
}

/** Downscale the image to ≤128px and read its pixels. SVG logos work too. */
async function readImage(file: File): Promise<Uint8ClampedArray> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const k = Math.min(1, 128 / Math.max(img.naturalWidth || 128, img.naturalHeight || 128));
    const w = Math.max(1, Math.round((img.naturalWidth || 128) * k));
    const h = Math.max(1, Math.round((img.naturalHeight || 128) * k));
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
    ctx.drawImage(img, 0, 0, w, h);
    return ctx.getImageData(0, 0, w, h).data;
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Google Fonts family names, so imported fonts that aren't on Google stay local. */
let googleFonts: Promise<Set<string>> | null = null;
const loadGoogleFonts = () =>
  (googleFonts ??= fetch("/api/fonts")
    .then((r) => (r.ok ? (r.json() as Promise<Array<{ family: string }>>) : []))
    .then((list) => new Set(list.map((f) => f.family.toLowerCase())))
    .catch(() => new Set<string>()));

const isTokenFile = (f: File) => /\.(json|css)$/i.test(f.name) || f.type === "application/json" || f.type === "text/css";

const titleCase = (s: string) => s.replace(/\.[a-z0-9]+$/i, "").replace(/[-_]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()).trim();

/**
 * "Import an existing brand": read a website, an image or a token file, show what was found (and what fell
 * back to defaults), let the user swap the accent, then create the system.
 */
export function ExtractDialog({ onBack, onClose }: { onBack: () => void; onClose: () => void }) {
  const [source, setSource] = useState<Source>("site");
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  /** The site refused or timed out: offer the screenshot route instead. */
  const [blocked, setBlocked] = useState(false);
  const reading = useRef<AbortController | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [drag, setDrag] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const file = useRef<HTMLInputElement>(null);

  useEffect(() => {
    input.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const readSite = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (busy || !url.trim()) return;
    setBusy(true);
    setError(null);
    setBlocked(false);
    const ctrl = new AbortController();
    reading.current = ctrl;
    // The server gives up on slow sites itself; this is the backstop.
    const timer = window.setTimeout(() => ctrl.abort("timeout"), 30_000);
    try {
      const res = await fetch("/api/extract", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ url }), signal: ctrl.signal });
      const data = (await res.json()) as { error?: string; blocked?: boolean; name?: string; url?: string; extraction?: Extraction };
      if (!res.ok || !data.extraction) {
        setBlocked(!!data.blocked);
        throw new Error(data.error ?? "Couldn’t read that site.");
      }
      setResult({ name: data.name ?? "Imported system", source: new URL(data.url!).hostname.replace(/^www\./, ""), extraction: data.extraction });
    } catch (err) {
      if (ctrl.signal.aborted) {
        if (ctrl.signal.reason === "timeout") {
          setBlocked(true);
          setError("That site took too long to answer.");
        }
        return; // cancelled: no message needed
      }
      setError(err instanceof Error ? err.message : "Couldn’t read that site.");
    } finally {
      window.clearTimeout(timer);
      reading.current = null;
      setBusy(false);
    }
  };

  const useScreenshot = () => {
    setSource("image");
    setError(null);
    setBlocked(false);
  };

  const readTokens = async (f: File) => {
    setBusy(true);
    setError(null);
    try {
      const google = await loadGoogleFonts();
      const r = importTokenFile(await f.text(), f.name, google.size ? { isGoogleFont: (n) => google.has(n.toLowerCase()) } : {});
      const what = r.kind === "tokencraft" ? importKindLabel(r.kind) : `${importKindLabel(r.kind)}, ${r.tokenCount} tokens`;
      setResult({ name: r.name, source: `${f.name} (${what})`, extraction: r.extraction });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn’t read that file.");
    } finally {
      setBusy(false);
    }
  };

  /** Images give colours; token files (.json, .css) give the whole system. Either tab takes either. */
  const readFile = async (f: File | undefined) => {
    if (!f) return;
    if (isTokenFile(f)) return readTokens(f);
    if (!f.type.startsWith("image/")) return setError(source === "file" ? "That isn’t a token file. Try a .json or .css file." : "That isn’t an image. Try a PNG, JPG, SVG or WebP.");
    setBusy(true);
    setError(null);
    try {
      const extraction = extractFromPixels(await readImage(f));
      setResult({ name: titleCase(f.name) || "Imported system", source: f.name, extraction });
    } catch {
      setError("Couldn’t read that image.");
    } finally {
      setBusy(false);
    }
  };

  return (
    // Anchored near the top rather than centred, so its top edge stays put as it grows from
    // the short "enter a site" step to the taller results.
    <div className="fixed inset-0 z-40 flex items-start justify-center bg-scrim p-6 pt-[12vh]" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="extract-title"
        onClick={(e) => e.stopPropagation()}
        className="tc-dialog flex max-h-[calc(100%-6vh)] w-[min(600px,100%)] flex-col gap-5 overflow-y-auto rounded-dialog bg-paper p-6 shadow-dialog"
      >
        <header className="flex items-start gap-3">
          <button
            onClick={result ? () => setResult(null) : onBack}
            aria-label="Back"
            className="tc-press -ml-2 -mt-1 flex size-8 shrink-0 items-center justify-center rounded-chip text-ink/50 hover:bg-ink/[0.05] hover:text-ink"
          >
            <ArrowLeft size={16} />
          </button>
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <h2 id="extract-title" className="text-label">
              {result ? "Here’s what we found" : "Start from an existing brand"}
            </h2>
            <p className="text-help text-ink/64">
              {result
                ? `From ${result.source}. Anything we couldn’t find uses our defaults; you can change all of it in the builder.`
                : "Read the colours, fonts, corners and spacing from a live website or a token file, or the colours from a logo or screenshot."}
            </p>
          </div>
          <button onClick={onClose} aria-label="Close" className="tc-press -mr-2 -mt-1 flex size-8 shrink-0 items-center justify-center rounded-chip text-ink/50 hover:bg-ink/[0.05] hover:text-ink">
            <X size={16} />
          </button>
        </header>

        {result ? (
          <Review result={result} onChange={setResult} />
        ) : (
          <>
            <div role="tablist" aria-label="Source" className="flex gap-1 self-start rounded-[12px] bg-ink/[0.04] p-1">
              {(
                [
                  ["site", "Website", <Globe key="g" size={14} />],
                  ["image", "Image", <ImageIcon key="i" size={14} />],
                  ["file", "Token file", <Braces key="f" size={14} />],
                ] as const
              ).map(([id, label, icon]) => (
                <button
                  key={id}
                  role="tab"
                  aria-selected={source === id}
                  onClick={() => (setSource(id), setError(null), setBlocked(false))}
                  className={`tc-press flex h-8 items-center gap-1.5 rounded-[8px] px-3 text-ui ${source === id ? "bg-paper text-ink shadow-ring" : "text-ink/64 hover:text-ink"}`}
                >
                  {icon} {label}
                </button>
              ))}
            </div>

            {source === "site" ? (
              <form onSubmit={readSite} className="flex flex-col gap-2">
                <div className="flex items-center gap-2 rounded-[12px] bg-paper p-1 pl-3 shadow-ring focus-within:shadow-[0_0_0_1.5px_var(--color-ink)]">
                  <input
                    ref={input}
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                    placeholder="stripe.com"
                    aria-label="Website address"
                    inputMode="url"
                    autoComplete="url"
                    spellCheck={false}
                    className="min-w-0 flex-1 bg-transparent text-ui outline-none placeholder:text-ink/30"
                  />
                  <button
                    type="submit"
                    disabled={busy || !url.trim()}
                    className="tc-press flex h-8 shrink-0 items-center gap-1.5 rounded-[8px] bg-ink px-3 text-ui text-paper disabled:opacity-40"
                  >
                    {busy && <Loader2 size={14} className="animate-spin" />} {busy ? "Reading…" : "Read site"}
                  </button>
                  {busy && (
                    <button type="button" onClick={() => reading.current?.abort()} className="tc-press h-8 shrink-0 rounded-[8px] px-2.5 text-ui text-ink/64 hover:bg-ink/[0.04] hover:text-ink">
                      Cancel
                    </button>
                  )}
                </div>
                <p className="text-help text-ink/50">We read the page’s public stylesheets. Sites that build their styles only in the browser may show fewer results.</p>
              </form>
            ) : (
              <button
                type="button"
                onClick={() => file.current?.click()}
                onDragOver={(e) => (e.preventDefault(), setDrag(true))}
                onDragLeave={() => setDrag(false)}
                onDrop={(e) => (e.preventDefault(), setDrag(false), void readFile(e.dataTransfer.files[0]))}
                className={`tc-press flex h-40 flex-col items-center justify-center gap-2 rounded-[12px] border border-dashed text-help transition-colors ${
                  drag ? "border-ink/40 bg-ink/[0.04] text-ink" : "border-ink/16 text-ink/64 hover:bg-ink/[0.02]"
                }`}
              >
                {busy ? <Loader2 size={20} className="animate-spin" /> : <Upload size={20} />}
                {source === "file" ? (
                  <>
                    <span className="text-ui text-ink">Drop a token file</span>
                    <span className="max-w-[400px] text-balance">W3C design tokens, Tokens Studio, a shadcn theme, CSS variables or a TokenCraft export. It stays on your computer.</span>
                  </>
                ) : (
                  <>
                    <span className="text-ui text-ink">Drop a logo, screenshot or moodboard</span>
                    <span>or click to choose one. It stays on your computer.</span>
                  </>
                )}
                <input
                  key={source}
                  ref={file}
                  type="file"
                  accept={source === "file" ? IMPORT_ACCEPT : "image/*"}
                  hidden
                  onChange={(e) => void readFile(e.target.files?.[0])}
                />
              </button>
            )}

            {error && (
              <div role="alert" className="flex items-center gap-3 rounded-[12px] bg-fail/[0.08] py-2 pl-3 pr-2 text-help text-fail">
                <p className="min-w-0 flex-1">
                  {error}
                  {blocked && source === "site" && <span className="text-ink/64"> A screenshot of the site gives you its colours instead.</span>}
                </p>
                {blocked && source === "site" && (
                  <button onClick={useScreenshot} className="tc-press flex h-8 shrink-0 items-center gap-1.5 rounded-[8px] bg-paper px-2.5 text-ui text-ink shadow-ring hover:bg-ink/[0.02]">
                    <ImageIcon size={14} /> Use a screenshot
                  </button>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function Tag({ f }: { f: Finding<unknown> }) {
  // "--brand, used 4 times": the variable name in mono so "--" doesn't read as a dash.
  const [, name, rest] = /^(--[\w-]+)(.*)$/.exec(f.note ?? "") ?? [];
  return f.origin === "found" ? (
    f.note ? (
      <span className="min-w-0 flex-1 basis-0 truncate text-right text-help text-ink/50" title={f.note}>
        {name ? <code className="font-mono text-[12px]">{name}</code> : null}
        {name ? rest : f.note}
      </span>
    ) : null
  ) : (
    <span className="ml-auto shrink-0 rounded-full bg-ink/[0.05] px-2 text-[12px] leading-5 text-ink/50">Default</span>
  );
}

function Row({ label, children, f }: { label: string; children: React.ReactNode; f: Finding<unknown> }) {
  return (
    <div className="flex min-h-11 items-center gap-3 px-3 py-1.5 odd:bg-paper/60">
      <span className="w-24 shrink-0 text-help text-ink/50">{label}</span>
      {/* The value keeps its natural width; the note takes what's left and truncates. */}
      <span className="flex min-w-0 shrink items-center gap-2">{children}</span>
      <Tag f={f} />
    </div>
  );
}

const Swatch = ({ hex, size = 20 }: { hex: string; size?: number }) => (
  <span className="block shrink-0 rounded-[6px] shadow-[inset_0_0_0_1px_rgb(0_0_0/0.08)]" style={{ background: hex, width: size, height: size }} />
);

function Review({ result, onChange }: { result: Result; onChange: (r: Result) => void }) {
  const x = result.extraction;
  const c = x.config;
  const [name, setName] = useState(result.name);
  const [busy, setBusy] = useState(false);
  const local = c.typography.localFonts ?? [];
  const standIns = Object.values(c.typography.fontStandIns ?? {});
  useGoogleFonts([c.typography.headingFamily, c.typography.bodyFamily, ...standIns], local);

  const setAccent = (hex: string) => {
    const config: SystemConfig = structuredClone(c);
    config.color.accent = hex;
    onChange({ ...result, extraction: { ...x, config, accent: { ...x.accent, value: hex, origin: "found", note: "Picked by you" } } });
  };
  const neutrals = generateNeutralRamp(c.color.accent, c.color.neutralTint);

  return (
    <div className="flex flex-col gap-4">
      <label className="flex flex-col gap-1.5">
        <span className="text-help text-ink/50">Name</span>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="h-10 rounded-[12px] bg-paper px-3 text-ui shadow-ring outline-none focus:shadow-[0_0_0_1.5px_var(--color-ink)]"
        />
      </label>

      <div className="flex flex-col overflow-hidden rounded-[12px] bg-ink/[0.03] py-1">
        <Row label="Accent" f={x.accent}>
          <Swatch hex={c.color.accent} />
          <span className="shrink-0 font-mono text-[13px] uppercase">{c.color.accent}</span>
        </Row>
        {x.palette.length > 1 && (
          <div className="flex items-center gap-3 px-3 py-1.5">
            <span className="w-24 shrink-0 text-help text-ink/50">Also seen</span>
            <span className="flex flex-wrap gap-1.5">
              {x.palette.map((hex) => (
                <button
                  key={hex}
                  onClick={() => setAccent(hex)}
                  aria-label={`Use ${hex} as the accent`}
                  title={`Use ${hex} as the accent`}
                  className="tc-press relative flex size-7 items-center justify-center rounded-[8px] shadow-[inset_0_0_0_1px_rgb(0_0_0/0.08)]"
                  style={{ background: hex }}
                >
                  {hex === c.color.accent && <Check size={14} className="text-white mix-blend-difference" />}
                </button>
              ))}
            </span>
          </div>
        )}
        <Row label="Neutrals" f={x.neutralTint}>
          <span className="flex gap-0.5">
            {[100, 300, 500, 700, 900].map((s) => (
              <Swatch key={s} hex={neutrals[s as 100]} size={16} />
            ))}
          </span>
          <span className="text-help text-ink/64">{Math.round(c.color.neutralTint * 100)}% tint</span>
        </Row>
        <Row label="States" f={STATE_NAMES.some((s) => x.states[s].origin === "found") ? { value: 0, origin: "found", note: `${STATE_NAMES.filter((s) => x.states[s].origin === "found").length} of 4 found` } : x.states.destructive}>
          {STATE_NAMES.map((s) => (
            <span key={s} title={`${s}${x.states[s].origin === "default" ? " (default)" : ""}`} className={x.states[s].origin === "default" ? "opacity-40" : ""}>
              <Swatch hex={c.color.states[s]} size={16} />
            </span>
          ))}
        </Row>
        <Row label="Headings" f={x.headingFamily}>
          <span className="truncate text-[17px] leading-6" style={{ fontFamily: previewStack(c.typography, c.typography.headingFamily) }}>
            {c.typography.headingFamily}
          </span>
          <FontHere typography={c.typography} family={c.typography.headingFamily} />
        </Row>
        <Row label="Body" f={x.bodyFamily}>
          <span className="truncate text-ui" style={{ fontFamily: previewStack(c.typography, c.typography.bodyFamily) }}>
            {c.typography.bodyFamily}, {c.typography.baseSize}px
          </span>
          <FontHere typography={c.typography} family={c.typography.bodyFamily} />
        </Row>
        <Row label="Corners" f={x.radius}>
          {(["sm", "md", "lg"] as const).map((k) => (
            <span key={k} className="size-5 border-l-[1.5px] border-t-[1.5px] border-ink/50" style={{ borderTopLeftRadius: c.radius[k] }} />
          ))}
          <span className="text-help tabular-nums text-ink/64">
            {c.radius.sm} / {c.radius.md} / {c.radius.lg}px
          </span>
        </Row>
        <Row label="Spacing" f={x.spacing}>
          <span className="text-ui">{x.spacing.value} grid</span>
        </Row>
      </div>

      <div className="flex justify-end gap-2">
        <button
          disabled={busy || !name.trim()}
          onClick={() => {
            setBusy(true);
            void startSystem(name.trim(), c);
          }}
          className="tc-press flex h-9 items-center gap-1.5 rounded-control bg-ink px-4 text-ui text-paper shadow-primary disabled:opacity-40"
        >
          {busy && <Loader2 size={14} className="animate-spin" />} Create system
        </button>
      </div>
    </div>
  );
}

/** Beside an imported font: is it on this computer, and if not, what's standing in for it. */
function FontHere({ typography, family }: { typography: SystemConfig["typography"]; family: string }) {
  const standIn = standInOf(typography, family);
  const here = useFontAvailable(family);
  if (!(typography.localFonts ?? []).includes(family) || here === null) return null;
  const text = here ? "installed on this computer" : standIn ? `not on Google Fonts, shown in ${standIn}` : "not on Google Fonts or this computer";
  return (
    <span className="truncate text-help text-ink/50" title={here ? `You have ${family} installed. Anyone without it sees ${standIn ?? "a default font"}.` : `${family} isn’t on Google Fonts or this computer. ${standIn ? `${standIn} is the closest Google Font.` : ""}`}>
      · {text}
    </span>
  );
}
