"use client";

import { SysIcon } from "./SysIcon";
import type { CSSProperties, ReactNode } from "react";
import { useFrame } from "./ScaledFrame";
import { Mark, Skel, muted, text, v, type State } from "./kit";

/*
 * Dashboard template — rebuilt from the TokenCraft Figma design (file 92PtXj…, node 1020:21234):
 * a grey skeleton sidebar with one real "Discovery" item, a top bar with an accent action,
 * five headline figures, an incidents chart, and a prompts table. Every value is a token.
 */

const medium = v("font-weight-medium") as CSSProperties["fontWeight"];
const icon = (size = 16, color = v("color-foreground")): CSSProperties => ({ width: size, height: size, flexShrink: 0, color });

/* ── Sidebar ─────────────────────────────────────────────────────── */

function SkelItem({ w }: { w: number }) {
  return (
    <div style={{ padding: `0 ${v("spacing-sm")}` }}>
      <div style={{ display: "flex", alignItems: "center", gap: 6, height: 32, padding: `0 ${v("spacing-sm")}` }}>
        <Skel w={16} h={16} tone="mid" style={{ borderRadius: v("radius-sm") }} />
        <Skel w={w} h={12} tone="mid" />
      </div>
    </div>
  );
}

function NavGroup({ head, items, active }: { head: number | string; items: number[]; active?: { at: number; label: string } }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 1 }}>
      <div style={{ display: "flex", alignItems: "center", height: 28, padding: `0 ${v("spacing-lg")}` }}>
        {typeof head === "string" ? <span style={{ ...text("body-xs"), ...muted }}>{head}</span> : <Skel w={head} h={12} tone="mid" />}
      </div>
      {items.map((w, i) =>
        active && active.at === i ? (
          <div key={i} style={{ padding: `0 ${v("spacing-sm")}` }}>
            <div
              className="tc-press"
              style={{ ...text("body-sm"), fontWeight: medium, display: "flex", alignItems: "center", gap: 6, height: 32, padding: `0 ${v("spacing-sm")}`, borderRadius: v("radius-field"), background: v("color-neutral-200"), color: v("color-foreground") }}
            >
              <SysIcon name="scan" style={icon(14)} />
              {active.label}
            </div>
          </div>
        ) : (
          <SkelItem key={i} w={w} />
        ),
      )}
    </div>
  );
}

function Sidebar() {
  return (
    <aside style={{ width: 244, flexShrink: 0, display: "flex", flexDirection: "column", background: v("color-neutral-100"), borderRight: `1px solid ${v("color-neutral-200")}` }}>
      <div style={{ padding: `${v("spacing-sm")} ${v("spacing-md")}`, borderBottom: `1px solid ${v("color-neutral-100")}` }}>
        <span style={{ ...text("body-sm"), fontWeight: 600, display: "flex", alignItems: "center", gap: 6, height: 32, padding: `0 ${v("spacing-sm")}`, color: v("color-foreground") }}>
          <Mark size={16} />
          TokenCraft
          <SysIcon name="chevron-down" style={icon(12, v("color-muted-foreground"))} />
        </span>
      </div>
      <div style={{ flex: 1, minHeight: 0, overflow: "hidden", display: "flex", flexDirection: "column", gap: v("spacing-sm"), padding: `${v("spacing-sm")} 0` }}>
        <NavGroup head={36} items={[74, 66]} />
        <NavGroup head={36} items={[48, 70]} />
        <NavGroup head="Prompts" items={[70, 0]} active={{ at: 1, label: "Discovery" }} />
        <NavGroup head={44} items={[46, 42]} />
        <NavGroup head={44} items={[78, 56, 36]} />
        <NavGroup head={84} items={[80, 68, 70]} />
        <NavGroup head={40} items={[38, 50, 28]} />
      </div>
      <div style={{ height: 48, flexShrink: 0, display: "flex", alignItems: "center", gap: v("spacing-sm"), padding: `0 ${v("spacing-lg")}`, borderTop: `1px solid ${v("color-neutral-100")}` }}>
        <Skel w={20} h={20} tone="mid" />
        <Skel w={64} h={12} tone="mid" />
      </div>
    </aside>
  );
}

/* ── Top bar, figures, chart ─────────────────────────────────────── */

function TopBar() {
  return (
    <div style={{ height: 48, flexShrink: 0, display: "flex", alignItems: "center", gap: 4, padding: "0 10px", background: v("color-background"), borderBottom: `1px solid ${v("color-neutral-100")}` }}>
      <span style={{ width: 28, height: 28, display: "inline-flex", alignItems: "center", justifyContent: "center" }}>
        <SysIcon name="sidebar" style={icon(16)} />
      </span>
      <Skel w={96} h={12} />
      <span style={{ flex: 1 }} />
      <span className="tc-press" style={{ height: 28, padding: "0 10px", display: "inline-flex", alignItems: "center", borderRadius: v("button-radius"), background: v("color-neutral-100") }}>
        <SysIcon name="message" style={icon(16)} />
      </span>
      <span
        className="tc-press"
        style={{ ...text("body-sm"), fontWeight: medium, display: "inline-flex", alignItems: "center", gap: 6, padding: `${v("spacing-xs")} ${v("spacing-md")}`, borderRadius: v("button-radius"), background: v("color-accent"), color: v("color-accent-foreground") }}
      >
        <SysIcon name="plus" style={icon(16, "currentColor")} />
        New Discovery
      </span>
    </div>
  );
}

function Change({ state, children }: { state: State; children: ReactNode }) {
  return (
    <span style={{ ...text("body-xs"), fontWeight: medium, padding: 2, borderRadius: v("radius-sm"), background: v(`color-${state}-subtle`), color: v(`color-${state}-text`) }}>{children}</span>
  );
}

const FIGURES: Array<[string, string, string, State]> = [
  ["Open incidents", "04", "-12%", "destructive"],
  ["Awaiting your review", "03", "+0%", "warning"],
  ["Resolved", "12", "+25%", "success"],
  ["Escalated", "02", "-50%", "success"],
  ["Mean time to resolve", "42 min", "+42%", "success"],
];

function Figures() {
  const { band } = useFrame();
  // Five figures when wide, four at medium, a 2-up grid when narrow.
  const shown = band === "lg" ? FIGURES : FIGURES.filter((_, i) => i !== 3);
  return (
    <div
      style={{
        display: band === "sm" ? "grid" : "flex",
        gridTemplateColumns: "1fr 1fr",
        gap: v("spacing-xl"),
        padding: band === "sm" ? "24px 20px" : `40px 20px`,
        borderBottom: `1px solid ${v("color-neutral-100")}`,
      }}
    >
      {shown.map(([label, value, change, state], i) => (
        <div key={i} style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", alignItems: "flex-start", gap: v("spacing-xs") }}>
          <span style={{ ...text("body-sm"), fontWeight: 400, ...muted }}>{label}</span>
          <span style={{ ...text("h4"), fontWeight: medium, color: v("color-foreground"), fontVariantNumeric: "tabular-nums" }}>{value}</span>
          <Change state={state}>{change}</Change>
        </div>
      ))}
    </div>
  );
}

/** Incidents line: quiet until a spike, with one highlighted column. */
const SERIES = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 26, 12, 46, 18, 30, 16, 52, 20, 20, 104, 50, 38, 18, 30, 34, 2, 46, 40, 12, 14, 18, 44, 32, 40, 18];

function IncidentsChart() {
  const W = 1365;
  const H = 250;
  const max = 120;
  const startAt = 12; // the line starts partway, as in the design
  const step = W / (SERIES.length - 1);
  const pts = SERIES.map((y, i) => [i * step, H - (y / max) * H] as const).slice(startAt);
  const d = pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  const peak = pts.reduce((a, b) => (b[1] < a[1] ? b : a));
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: v("spacing-lg"), paddingBottom: v("spacing-xl"), borderBottom: `1px solid ${v("color-neutral-100")}` }}>
      <div style={{ position: "relative", height: 258 }}>
        {/* Dashed horizontal grid */}
        {[0, 1, 2, 3].map((i) => (
          <div key={i} style={{ position: "absolute", left: 0, right: 0, top: 4 + i * 80, borderTop: `1px dashed ${v("color-neutral-200")}` }} />
        ))}
        {/* Vertical grid */}
        <div style={{ position: "absolute", inset: "0 0 8px 0", display: "flex", justifyContent: "space-between", padding: "0 36px" }}>
          {Array.from({ length: 9 }, (_, i) => (
            <span key={i} style={{ width: 1, background: v("color-neutral-100") }} />
          ))}
        </div>
        {/* Highlighted column at the peak */}
        <div style={{ position: "absolute", top: 0, bottom: 8, left: `${(peak[0] / W) * 100}%`, display: "flex" }}>
          <span style={{ width: 1, background: v("color-accent-200") }} />
          <span style={{ width: 15, background: v("color-accent-50") }} />
        </div>
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" style={{ position: "absolute", left: 0, top: 0, width: "100%", height: H }} aria-hidden>
          <path d={d} fill="none" stroke="var(--color-accent)" strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
        </svg>
        <span style={{ position: "absolute", left: `calc(${(peak[0] / W) * 100}% - 3px)`, top: peak[1] - 3, width: 6, height: 6, borderRadius: v("radius-full"), background: v("color-warning") }} />
      </div>
      <div style={{ display: "flex", padding: "0 36px" }}>
        {Array.from({ length: 8 }, (_, i) => (
          <span key={i} style={{ ...text("body-xs"), flex: 1, textAlign: i === 0 ? "left" : i === 7 ? "right" : "center", color: v("color-neutral-400") }}>
            1pm
          </span>
        ))}
      </div>
    </div>
  );
}

/* ── Table ───────────────────────────────────────────────────────── */

const PEOPLE: Record<string, State | "accent"> = { "Robert Pattinson": "accent", "Tom Holland": "success", Zendaya: "destructive", "Jenifer Lawrence": "warning" };
const STATUS: Record<string, State | "neutral"> = { Approved: "success", Rejected: "destructive", "Needs attention": "warning", Open: "info", Unassigned: "neutral" };
const PERSONA_ICON: Record<string, ReactNode> = {
  "domain investor": <SysIcon name="user" style={icon(14)} />,
  "startup founder": <SysIcon name="rocket" style={icon(14)} />,
  "domain broker": <SysIcon name="handshake" style={icon(14)} />,
  entrepreneur: <SysIcon name="briefcase" style={icon(14)} />,
};

const Q1 = "List the main security features to look for in a domain escrow platform.";
const Q2 = "Why is it important to use a trusted third party for domain ownership transfers?";
const Q3 = "What documentation is usually required to initiate a domain escrow transaction?";
const ROWS: Array<[string, string, string, string]> = [
  [Q1, "Robert Pattinson", "Approved", "domain investor"],
  [Q2, "Tom Holland", "Rejected", "startup founder"],
  [Q3, "Zendaya", "Needs attention", "domain broker"],
  [Q2, "Jenifer Lawrence", "Open", "startup founder"],
  [Q2, "Zendaya", "Unassigned", "startup founder"],
  [Q2, "Tom Holland", "Rejected", "startup founder"],
  [Q2, "Robert Pattinson", "Open", "startup founder"],
  [Q2, "Jenifer Lawrence", "Approved", "startup founder"],
  [Q2, "Tom Holland", "Open", "startup founder"],
];

export function StatusBadge({ status }: { status: string }) {
  const s = STATUS[status] ?? "neutral";
  const neutral = s === "neutral";
  return (
    <span
      style={{
        ...text("body-xs"),
        fontWeight: medium,
        padding: "2px 4px",
        borderRadius: v("radius-sm"),
        whiteSpace: "nowrap",
        background: neutral ? v("color-neutral-100") : v(`color-${s}-subtle`),
        color: neutral ? v("color-muted-foreground") : v(`color-${s}-text`),
      }}
    >
      {status}
    </span>
  );
}

export function PersonaCell({ persona }: { persona: string }) {
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 6, ...text("body-xs"), fontWeight: medium, color: v("color-foreground") }}>
      {PERSONA_ICON[persona]}
      {persona}
    </span>
  );
}

function Person({ name }: { name: string }) {
  const tone = PEOPLE[name] ?? "accent";
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: v("spacing-sm"), ...text("body-sm"), fontWeight: medium, color: v("color-foreground"), whiteSpace: "nowrap" }}>
      <span
        style={{
          width: 16,
          height: 16,
          borderRadius: v("radius-full"),
          background: tone === "accent" ? v("color-accent") : v(`color-${tone}`),
          color: tone === "accent" ? v("color-accent-foreground") : v(`color-${tone}-foreground`),
          fontSize: 9,
          fontWeight: 600,
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {name[0]}
      </span>
      {name}
    </span>
  );
}

const COLS: Array<[string, CSSProperties]> = [
  ["Prompt", { flex: 1, minWidth: 0 }],
  ["Branding", { width: 176 }],
  ["Status", { width: 144 }],
  ["Personas", { width: 176 }],
];

function PromptsTable() {
  const { band } = useFrame();
  // Columns drop off as the canvas narrows: Personas first, then Branding.
  const hidden = (i: number) => (band === "sm" && (i === 1 || i === 3)) || (band === "md" && i === 3);
  const cell = (i: number): CSSProperties => ({ ...COLS[i]![1], padding: `0 ${v("spacing-lg")}`, display: hidden(i) ? "none" : "flex", alignItems: "center" });
  return (
    <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column", overflow: "hidden" }}>
      <div style={{ height: 48, flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "space-between", padding: `0 ${v("spacing-lg")}`, borderBottom: `1px solid ${v("color-neutral-100")}` }}>
        <span style={{ ...text("body-sm"), fontWeight: 600, color: v("color-foreground") }}>Domain escrow services</span>
        <Skel w={112} h={28} style={{ borderRadius: v("button-radius") }} />
      </div>
      <div style={{ height: 40, flexShrink: 0, display: "flex", alignItems: "center", gap: v("spacing-sm"), background: v("color-neutral-100") }}>
        {COLS.map(([label], i) => (
          <span key={label} style={{ ...cell(i), ...text("body-xs"), fontWeight: medium, color: v("color-neutral-500") }}>
            {label}
          </span>
        ))}
      </div>
      {ROWS.map(([q, who, status, persona], r) => (
        <div key={r} style={{ height: 44, flexShrink: 0, display: "flex", alignItems: "center", gap: v("spacing-sm"), borderBottom: `1px solid ${v("color-neutral-100")}` }}>
          <span style={{ ...cell(0), ...text("body-sm"), fontWeight: medium, color: v("color-foreground") }}>
            <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{q}</span>
          </span>
          <span style={cell(1)}>
            <Person name={who} />
          </span>
          <span style={cell(2)}>
            <StatusBadge status={status} />
          </span>
          <span style={cell(3)}>
            <PersonaCell persona={persona} />
          </span>
        </div>
      ))}
    </div>
  );
}

export function Dashboard() {
  const { band } = useFrame();
  return (
    <div style={{ height: "100%", display: "flex", overflow: "hidden", background: v("color-background"), color: v("color-foreground") }}>
      {band !== "sm" && <Sidebar />}
      <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column" }}>
        <TopBar />
        <Figures />
        <IncidentsChart />
        <PromptsTable />
      </div>
    </div>
  );
}
