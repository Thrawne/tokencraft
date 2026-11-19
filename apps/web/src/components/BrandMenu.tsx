"use client";

import { brandConfig } from "@tokencraft/core";
import { Check, ChevronDown, Pencil, Plus, Trash2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useBuilder } from "@/lib/store";

const item = "tc-press flex h-8 w-full items-center gap-2 rounded-[8px] px-2 text-left text-[14px] tracking-[-0.01em] text-ink hover:bg-g-50";

/** The brand's accent, as a small dot beside its name. */
function Swatch({ color }: { color: string }) {
  return <span aria-hidden className="size-3 shrink-0 rounded-full shadow-[inset_0_0_0_1px_rgb(0_0_0/0.1)]" style={{ background: color }} />;
}

/** A one-line name field inside the menu: Enter saves, Escape cancels. */
function NameInput({ initial, placeholder, onDone }: { initial: string; placeholder: string; onDone: (name: string | null) => void }) {
  const [value, setValue] = useState(initial);
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    ref.current?.focus();
    ref.current?.select();
  }, []);
  return (
    <input
      ref={ref}
      aria-label={placeholder}
      placeholder={placeholder}
      value={value}
      onChange={(e) => setValue(e.target.value)}
      onKeyDown={(e) => {
        e.stopPropagation();
        if (e.key === "Enter") onDone(value.trim() || null);
        if (e.key === "Escape") onDone(null);
      }}
      onBlur={() => onDone(value.trim() || null)}
      className="h-8 w-full rounded-[8px] bg-g-50 px-2 text-[14px] tracking-[-0.01em] text-ink outline-none placeholder:text-g-400"
    />
  );
}

/**
 * Brand switcher beside the system name. Each brand has its own colours, fonts and radius;
 * everything else is shared. Adding a brand copies the one in view.
 */
export function BrandMenu() {
  const doc = useBuilder((s) => s.doc);
  const brand = useBuilder((s) => s.brand);
  const { setBrand, newBrand, renameBrand, deleteBrand } = useBuilder.getState();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<"new" | "rename" | null>(null);
  const brands = doc.brands ?? [];
  const current = brands.find((b) => b.id === brand);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const close = () => {
    setOpen(false);
    setEditing(null);
  };

  return (
    <div className="relative flex items-center gap-1.5">
      <span aria-hidden className="text-[14px] text-g-300">
        /
      </span>
      <button
        onClick={() => (open ? close() : setOpen(true))}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Brand: ${current?.name ?? "Main brand"}. Change brand`}
        title="Brands share spacing, type scale, shadows and motion; each has its own colours, fonts and radius"
        className={`tc-press -mx-1.5 flex h-7 items-center gap-1.5 rounded-[6px] px-1.5 text-[14px] tracking-[-0.01em] hover:bg-g-50 ${current ? "text-ink" : "text-g-500"}`}
      >
        <Swatch color={brandConfig(doc, brand).color.accent} />
        {current?.name ?? "Main brand"}
        <ChevronDown size={14} className={`text-g-400 transition-transform duration-200 ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <>
          <button aria-hidden tabIndex={-1} className="fixed inset-0 z-20 cursor-default" onClick={close} />
          <div role="menu" aria-label="Brands" className="tc-menu absolute left-3 top-9 z-30 flex w-60 flex-col rounded-[12px] bg-raised p-1 shadow-dialog">
            <p className="px-2 pb-1 pt-1.5 text-[12px] leading-4 text-g-400">Brands</p>
            {[{ id: null, name: "Main brand" }, ...brands].map((b) =>
              editing === "rename" && b.id === brand && b.id ? (
                <NameInput
                  key={b.id}
                  initial={b.name}
                  placeholder="Brand name"
                  onDone={(name) => {
                    if (name) renameBrand(b.id!, name);
                    setEditing(null);
                  }}
                />
              ) : (
                <button key={b.id ?? "main"} role="menuitemradio" aria-checked={b.id === brand} onClick={() => (setBrand(b.id), close())} className={item}>
                  <Swatch color={brandConfig(doc, b.id).color.accent} />
                  <span className="min-w-0 flex-1 truncate">{b.name}</span>
                  {b.id === brand && <Check size={14} className="shrink-0 text-g-500" />}
                </button>
              ),
            )}
            <span aria-hidden className="mx-2 my-1 h-px bg-g-50" />
            {editing === "new" ? (
              <NameInput
                initial=""
                placeholder="New brand name"
                onDone={(name) => {
                  if (name) newBrand(name);
                  close();
                }}
              />
            ) : (
              <button role="menuitem" onClick={() => setEditing("new")} className={item}>
                <Plus size={14} className="text-g-500" /> Add brand
                <span className="ml-auto text-[12px] text-g-400">copies {current?.name ?? "main"}</span>
              </button>
            )}
            {current && editing !== "new" && (
              <>
                <button role="menuitem" onClick={() => setEditing("rename")} className={item}>
                  <Pencil size={14} className="text-g-500" /> Rename {current.name}
                </button>
                <button role="menuitem" onClick={() => (deleteBrand(current.id), close())} className={`${item} text-fail`}>
                  <Trash2 size={14} /> Delete {current.name}
                </button>
              </>
            )}
          </div>
        </>
      )}
    </div>
  );
}

/** Shown above the controls while another brand is in view, so it's clear what an edit changes. */
export function BrandNote() {
  const name = useBuilder((s) => s.doc.brands?.find((b) => b.id === s.brand)?.name);
  if (!name) return null;
  return (
    <p className="mb-4 rounded-[10px] bg-g-25 px-3 py-2 text-[12px] leading-4 text-g-500">
      Editing <span className="font-semibold text-g-900">{name}</span>. Its colours, fonts and radius are its own; spacing, type scale, shadows, motion and icons are shared by every brand.
    </p>
  );
}
