"use client";

import { ICON_LIBRARIES, iconLibrary, type IconLibraryId } from "@tokencraft/core";
import { Check, ChevronDown } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { useBuilder } from "@/lib/store";
import { ICON_NAMES, IconLibraryProvider, SysIcon, type IconName } from "../preview/SysIcon";
import { Field } from "../ui";

const SAMPLE: IconName[] = ["arrow-right", "chart", "message", "calendar", "star", "send"];

/** Name, licence and a row of sample icons: the same anatomy in the trigger and the menu. */
function LibraryRow({ id }: { id: IconLibraryId }) {
  const lib = ICON_LIBRARIES.find((l) => l.id === id)!;
  return (
    <>
      <span className="flex min-w-0 flex-col">
        <span className="truncate text-[14px] leading-5 text-g-900">{lib.name}</span>
        <span className="truncate text-[12px] leading-4 text-g-400">{lib.license}</span>
      </span>
      <IconLibraryProvider value={lib.id}>
        <span className="ml-auto flex shrink-0 gap-2 text-g-600">
          {SAMPLE.map((n) => (
            <SysIcon key={n} name={n} size={16} />
          ))}
        </span>
      </IconLibraryProvider>
    </>
  );
}

/**
 * Icon library select. The trigger shows the chosen set with its preview icons; the menu
 * lists every set the same way. Arrow keys move, Enter picks, Escape closes.
 */
function LibrarySelect() {
  const current = useBuilder((s) => iconLibrary(s.config));
  const update = useBuilder((s) => s.update);
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const listId = useId();

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => !root.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("mousedown", onDown);
    // Focus the chosen item so the keyboard starts from it.
    root.current?.querySelector<HTMLElement>('[role="option"][aria-selected="true"]')?.focus();
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  const choose = (id: IconLibraryId) => {
    update((d) => void (d.icons = { library: id }));
    setOpen(false);
    trigger.current?.focus();
  };

  const onListKey = (e: React.KeyboardEvent) => {
    const items = [...(root.current?.querySelectorAll<HTMLElement>('[role="option"]') ?? [])];
    const i = items.indexOf(document.activeElement as HTMLElement);
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const next = e.key === "ArrowDown" ? Math.min(i + 1, items.length - 1) : Math.max(i - 1, 0);
      items[next]?.focus();
    }
    if (e.key === "Escape") {
      setOpen(false);
      trigger.current?.focus();
    }
    if (e.key === "Tab") setOpen(false);
  };

  // Field 12 radius; rows inside the menu are 8 with 4px inset (concentric).
  return (
    <div ref={root} className="relative">
      <button
        ref={trigger}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-label={`Icon library: ${current.name}`}
        onClick={() => setOpen((o) => !o)}
        onKeyDown={(e) => e.key === "ArrowDown" && (e.preventDefault(), setOpen(true))}
        className={`tc-press flex w-full items-center gap-3 rounded-[12px] bg-raised px-3 py-2.5 text-left transition-shadow duration-150 ${
          open ? "shadow-[0_0_0_1.5px_var(--color-ink)]" : "shadow-[0_0_0_1px_var(--color-g-100)] hover:shadow-[0_0_0_1px_var(--color-g-400)]"
        }`}
      >
        <LibraryRow id={current.id} />
        <ChevronDown size={16} className={`shrink-0 text-g-400 transition-transform duration-200 ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div
          id={listId}
          role="listbox"
          aria-label="Icon library"
          onKeyDown={onListKey}
          className="tc-menu tc-menu-down absolute inset-x-0 top-[calc(100%+6px)] z-30 flex flex-col rounded-[12px] bg-raised p-1 shadow-dialog"
        >
          {ICON_LIBRARIES.map((lib) => {
            const on = lib.id === current.id;
            return (
              <button
                key={lib.id}
                type="button"
                role="option"
                aria-selected={on}
                onClick={() => choose(lib.id)}
                className={`tc-press flex items-center gap-3 rounded-[8px] px-2 py-2 text-left outline-none hover:bg-g-50 focus-visible:bg-g-50 ${on ? "bg-g-25" : ""}`}
              >
                <LibraryRow id={lib.id} />
                <span className="flex w-4 shrink-0 justify-center text-g-900">{on && <Check size={14} />}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function IconsPanel() {
  const current = useBuilder((s) => iconLibrary(s.config));
  return (
    <>
      <Field label="Library" lock="icons" help="Free, open-source sets. The canvas, the Claude guide and the exports all use the one you pick.">
        <LibrarySelect />
      </Field>
      <Field label="In this system" help={`Every icon the canvas uses, drawn in ${current.name}.`}>
        <IconLibraryProvider value={current.id}>
          <div className="grid grid-cols-6 gap-1.5">
            {ICON_NAMES.map((n) => (
              <span key={n} title={n} className="flex aspect-square items-center justify-center rounded-[8px] bg-g-25 text-g-900">
                <SysIcon name={n} size={20} />
              </span>
            ))}
          </div>
        </IconLibraryProvider>
      </Field>
    </>
  );
}
