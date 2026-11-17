"use client";

import { ICON_LIBRARIES, iconLibrary } from "@tokencraft/core";
import { useBuilder } from "@/lib/store";
import { ICON_NAMES, IconLibraryProvider, SysIcon, type IconName } from "../preview/SysIcon";
import { Field } from "../ui";

const SAMPLE: IconName[] = ["arrow-right", "chart", "message", "calendar", "star", "send"];

export function IconsPanel() {
  const current = useBuilder((s) => iconLibrary(s.config));
  const update = useBuilder((s) => s.update);

  return (
    <>
      <Field label="Library" lock="icons" help="Free, open-source sets. The canvas, the Claude guide and the exports all use the one you pick.">
        <div role="radiogroup" aria-label="Icon library" className="flex flex-col gap-1.5">
          {ICON_LIBRARIES.map((lib) => {
            const on = lib.id === current.id;
            return (
              <button
                key={lib.id}
                role="radio"
                aria-checked={on}
                onClick={() => update((d) => void (d.icons = { library: lib.id }))}
                className={`tc-press flex items-center justify-between gap-3 rounded-[12px] px-3 py-2.5 text-left transition-shadow ${
                  on ? "bg-white shadow-[0_0_0_1.5px_#171717]" : "bg-g-25 shadow-[0_0_0_1px_var(--color-g-100)] hover:bg-white"
                }`}
              >
                <span className="flex min-w-0 flex-col">
                  <span className="truncate text-[14px] text-g-900">{lib.name}</span>
                  <span className="truncate text-[12px] text-g-400">{lib.license}</span>
                </span>
                <IconLibraryProvider value={lib.id}>
                  <span className="flex shrink-0 gap-2 text-g-600">
                    {SAMPLE.map((n) => (
                      <SysIcon key={n} name={n} size={16} />
                    ))}
                  </span>
                </IconLibraryProvider>
              </button>
            );
          })}
        </div>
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
