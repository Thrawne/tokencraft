"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Upload } from "lucide-react";
import type { FontFamily } from "@/lib/google-fonts";
import { addFontFiles, FONT_FILE_TYPES, removeLocalFont, useLocalFonts } from "@/lib/local-fonts";

let catalogue: Promise<FontFamily[]> | null = null;
export function loadCatalogue(): Promise<FontFamily[]> {
  catalogue ??= fetch("/api/fonts")
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error("fonts"))))
    .catch(() => {
      catalogue = null;
      return [];
    });
  return catalogue;
}

export function useFontCatalogue() {
  const [fonts, setFonts] = useState<FontFamily[] | null>(null);
  useEffect(() => {
    let live = true;
    loadCatalogue().then((f) => live && setFonts(f));
    return () => {
      live = false;
    };
  }, []);
  return fonts;
}

interface Option {
  family: string;
  /** Shown on the right: the Google category, "Uploaded" or "Installed". */
  tag: string;
  local: boolean;
  /** Uploaded fonts can be removed from this browser. */
  removable?: boolean;
}

/**
 * Searchable combobox over the full Google Fonts catalogue, plus the user's uploaded
 * fonts and any font installed on their computer (typed by name).
 */
export function FontPicker({
  value,
  onChange,
  label,
}: {
  value: string;
  onChange: (family: string, local: boolean) => void;
  label: string;
}) {
  const fonts = useFontCatalogue();
  const uploaded = useLocalFonts();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [uploadNote, setUploadNote] = useState<string | null>(null);
  const listId = useId();
  const root = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  const matches = useMemo<Option[]>(() => {
    const q = query.trim().toLowerCase();
    const has = (f: string) => !q || f.toLowerCase().includes(q);
    const mine: Option[] = uploaded.filter((f) => has(f.family)).map((f) => ({ family: f.family, tag: "Uploaded", local: true, removable: true }));
    const google: Option[] = (fonts ?? [])
      .filter((f) => has(f.family) && !uploaded.some((u) => u.family === f.family))
      .slice(0, 60)
      .map((f) => ({ family: f.family, tag: f.category, local: false }));
    const typed = query.trim();
    const exact = [...mine, ...google].some((o) => o.family.toLowerCase() === typed.toLowerCase());
    const installed: Option[] = typed && !exact ? [{ family: typed, tag: "Installed", local: true }] : [];
    return [...mine, ...google, ...installed];
  }, [fonts, uploaded, query]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => !root.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  const choose = (o: Option) => {
    onChange(o.family, o.local);
    setOpen(false);
    setQuery("");
    input.current?.blur();
  };

  const upload = async (files: FileList | null) => {
    if (!files?.length) return;
    const families = await addFontFiles(Array.from(files));
    if (!families.length) {
      setUploadNote("Those aren’t font files. Use .woff2, .woff, .ttf or .otf.");
      return;
    }
    setUploadNote(null);
    choose({ family: families[0]!, tag: "Uploaded", local: true });
  };

  return (
    <div ref={root} className="relative">
      <input
        ref={input}
        role="combobox"
        aria-label={label}
        aria-expanded={open}
        aria-controls={listId}
        aria-activedescendant={open && matches[active] ? `${listId}-${active}` : undefined}
        value={open ? query : value}
        placeholder={open ? `Search ${fonts?.length ?? ""} Google Fonts or your own` : undefined}
        onFocus={() => {
          setOpen(true);
          setActive(0);
        }}
        onChange={(e) => {
          setQuery(e.target.value);
          setActive(0);
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") (e.preventDefault(), setActive((a) => Math.min(a + 1, matches.length - 1)));
          if (e.key === "ArrowUp") (e.preventDefault(), setActive((a) => Math.max(a - 1, 0)));
          if (e.key === "Enter" && matches[active]) choose(matches[active]);
          if (e.key === "Escape") (setOpen(false), (e.target as HTMLInputElement).blur());
        }}
        className="h-[38px] w-full rounded-[8px] border border-g-100 bg-field px-3 text-[14px] text-g-900 outline-none focus:border-g-400"
        style={{ fontFamily: open ? undefined : `"${value}", var(--font-sans)` }}
      />
      {open && (
        <div className="absolute inset-x-0 top-11 z-20 flex max-h-80 flex-col rounded-[12px] bg-raised shadow-dialog">
          <ul id={listId} role="listbox" aria-label={`${label} options`} className="min-h-0 flex-1 overflow-auto p-1">
            {fonts === null && <li className="px-2 py-1.5 text-[13px] text-g-400">Loading fonts…</li>}
            {fonts?.length === 0 && !uploaded.length && <li className="px-2 py-1.5 text-[13px] text-g-400">Couldn’t load Google Fonts.</li>}
            {matches.map((o, i) => (
              <li
                key={`${o.tag}-${o.family}`}
                id={`${listId}-${i}`}
                role="option"
                aria-selected={o.family === value}
                onMouseDown={(e) => (e.preventDefault(), choose(o))}
                onMouseEnter={() => setActive(i)}
                className={`group flex cursor-pointer items-center justify-between gap-2 rounded-[8px] px-2 py-1.5 text-[14px] text-g-900 ${i === active ? "bg-g-50" : ""}`}
              >
                <span className="min-w-0 truncate" style={o.local && o.tag !== "Installed" ? { fontFamily: `"${o.family}", var(--font-sans)` } : undefined}>
                  {o.tag === "Installed" ? <>Use “{o.family}”</> : o.family}
                </span>
                <span className="flex shrink-0 items-center gap-1 text-[12px] text-g-400">
                  {o.tag === "Installed" ? "installed on this computer" : o.tag}
                  {o.removable && (
                    <button
                      type="button"
                      aria-label={`Remove ${o.family} from this browser`}
                      onMouseDown={(e) => (e.preventDefault(), e.stopPropagation(), void removeLocalFont(o.family))}
                      className="tc-press -mr-1 hidden size-5 items-center justify-center rounded-[6px] text-g-400 hover:bg-g-100 hover:text-g-900 group-hover:flex"
                    >
                      ×
                    </button>
                  )}
                </span>
              </li>
            ))}
          </ul>
          <div className="border-t border-g-100 p-1">
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => fileInput.current?.click()}
              className="tc-press flex w-full items-center gap-2 rounded-[8px] px-2 py-1.5 text-left text-[14px] text-g-900 hover:bg-g-50"
            >
              <Upload size={14} className="text-g-500" /> Upload font files…
              <span className="ml-auto text-[12px] text-g-400">woff2, woff, ttf, otf</span>
            </button>
            {uploadNote && <p className="px-2 pb-1 text-[12px] text-fail">{uploadNote}</p>}
          </div>
          <input
            ref={fileInput}
            type="file"
            multiple
            accept={FONT_FILE_TYPES}
            className="hidden"
            onChange={(e) => (void upload(e.target.files), (e.target.value = ""))}
          />
        </div>
      )}
    </div>
  );
}
