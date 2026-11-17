"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import type { FontFamily } from "@/lib/google-fonts";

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

/** Searchable combobox over the full Google Fonts catalogue. */
export function FontPicker({ value, onChange, label }: { value: string; onChange: (family: string) => void; label: string }) {
  const fonts = useFontCatalogue();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const listId = useId();
  const root = useRef<HTMLDivElement>(null);

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = fonts ?? [];
    return (q ? list.filter((f) => f.family.toLowerCase().includes(q)) : list).slice(0, 60);
  }, [fonts, query]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => !root.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  const choose = (family: string) => {
    onChange(family);
    setOpen(false);
    setQuery("");
  };

  return (
    <div ref={root} className="relative">
      <input
        role="combobox"
        aria-label={label}
        aria-expanded={open}
        aria-controls={listId}
        aria-activedescendant={open && matches[active] ? `${listId}-${active}` : undefined}
        value={open ? query : value}
        placeholder={open ? `Search ${fonts?.length ?? ""} Google Fonts` : undefined}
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
          if (e.key === "Enter" && matches[active]) choose(matches[active].family);
          if (e.key === "Escape") (setOpen(false), (e.target as HTMLInputElement).blur());
        }}
        className="h-[38px] w-full rounded-[8px] border border-g-100 bg-field px-3 text-[14px] text-g-900 outline-none focus:border-g-400"
        style={{ fontFamily: open ? undefined : `"${value}", var(--font-sans)` }}
      />
      {open && (
        <ul
          id={listId}
          role="listbox"
          className="absolute inset-x-0 top-11 z-20 max-h-72 overflow-auto rounded-[12px] bg-white p-1 shadow-dialog"
        >
          {fonts === null && <li className="px-2 py-1.5 text-[13px] text-g-400">Loading fonts…</li>}
          {fonts?.length === 0 && <li className="px-2 py-1.5 text-[13px] text-g-400">Couldn’t load Google Fonts.</li>}
          {fonts && fonts.length > 0 && matches.length === 0 && (
            <li className="px-2 py-1.5 text-[13px] text-g-400">No font named “{query}”.</li>
          )}
          {matches.map((f, i) => (
            <li
              key={f.family}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={f.family === value}
              onMouseDown={(e) => (e.preventDefault(), choose(f.family))}
              onMouseEnter={() => setActive(i)}
              className={`flex cursor-pointer items-center justify-between rounded-[8px] px-2 py-1.5 text-[14px] text-g-900 ${
                i === active ? "bg-g-50" : ""
              }`}
            >
              <span>{f.family}</span>
              <span className="text-[12px] text-g-400">{f.category}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
