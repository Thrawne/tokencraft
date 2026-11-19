"use client";

import { DEFAULT_MOTION, MOTION_ROLES, durationMs, type MotionEasing, type MotionSpeed } from "@tokencraft/core";
import { Play } from "lucide-react";
import { useState, type CSSProperties } from "react";
import { useBuilder } from "@/lib/store";
import { useSystem } from "@/lib/use-system";
import { Field, Segmented, TokenTag } from "../ui";

/**
 * Motion: one speed and one set of curves; five transition roles come from them.
 * Play runs every role at once with the system's own variables, so the difference shows.
 */
export function MotionPanel() {
  const motion = useBuilder((s) => s.config.motion ?? DEFAULT_MOTION);
  const update = useBuilder((s) => s.update);
  const dark = useBuilder((s) => s.dark);
  const { vars, darkVars } = useSystem();
  const [out, setOut] = useState(false);
  const plate: CSSProperties = { ...((dark ? darkVars : vars) as CSSProperties), background: "var(--color-surface)" };
  const set = (patch: Partial<typeof motion>) => update((d) => void (d.motion = { ...motion, ...patch }));

  return (
    <>
      <Field label="Speed" lock="motion" help="Scales every duration. Snappy suits tools people use all day; relaxed suits marketing pages.">
        <Segmented<MotionSpeed>
          label="Speed"
          value={motion.speed}
          options={[
            { value: "snappy", label: "Snappy" },
            { value: "default", label: "Default" },
            { value: "relaxed", label: "Relaxed" },
          ]}
          onChange={(speed) => set({ speed })}
        />
      </Field>

      <Field label="Curves" help="Crisp starts fast and settles long, so things feel instant. Gentle is the familiar standard curve.">
        <Segmented<MotionEasing>
          label="Curves"
          value={motion.easing}
          options={[
            { value: "crisp", label: "Crisp" },
            { value: "gentle", label: "Gentle" },
          ]}
          onChange={(easing) => set({ easing })}
        />
      </Field>

      <Field
        label="Roles"
        help="Use these in your UI. Under reduced motion, the CSS export turns all but feedback off."
        aside={
          <button
            onClick={() => setOut((o) => !o)}
            className="tc-press inline-flex h-6 shrink-0 items-center gap-1 rounded-[6px] px-1.5 text-[12px] text-g-500 hover:bg-g-50 hover:text-g-900"
          >
            <Play size={12} /> Play
          </button>
        }
      >
        {/* Plate 12 radius, 12 padding; tracks inside at 8 − … concentric enough at this size. */}
        <div className="flex flex-col gap-3 rounded-[12px] p-3" style={plate}>
          {Object.entries(MOTION_ROLES).map(([role, m]) => (
            <div key={role} className="flex items-center gap-3">
              <span className="flex w-[148px] shrink-0 flex-col">
                <span className="text-[14px] leading-5" style={{ color: "var(--color-foreground)" }}>
                  {role[0]!.toUpperCase() + role.slice(1)}
                </span>
                <span className="text-[12px] leading-4" style={{ color: "var(--color-muted-foreground)" }}>
                  {m.help}
                </span>
              </span>
              {/* A track the dot crosses; feedback scales instead, as a press would. */}
              <span className="relative h-6 min-w-0 flex-1 rounded-full" style={{ background: "var(--color-background)" }}>
                <span
                  className="absolute left-1 top-1 size-4 rounded-full"
                  style={{
                    background: "var(--color-accent)",
                    transition: `transform var(--transition-${role})`,
                    transform:
                      role === "feedback" ? `scale(${out ? 0.6 : 1})` : out ? "translateX(calc(var(--track, 1) * 1px))" : "translateX(0)",
                    ...(role === "feedback" ? { left: "50%", marginLeft: -8 } : {}),
                  }}
                  ref={(el) => {
                    // The distance is the track's width minus the dot, measured once it's laid out.
                    const track = el?.parentElement;
                    if (el && track) el.style.setProperty("--track", String(track.clientWidth - 24));
                  }}
                />
              </span>
              <TokenTag>{`${durationMs(m.duration, motion)}ms`}</TokenTag>
            </div>
          ))}
        </div>
      </Field>
    </>
  );
}
