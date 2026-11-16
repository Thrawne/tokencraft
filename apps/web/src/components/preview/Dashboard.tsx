"use client";

import {
  CircleHelp,
  Folder,
  LayoutGrid,
  MessageSquare,
  PanelLeft,
  Plus,
  Search,
  ChevronDown,
} from "lucide-react";
import type { CSSProperties, ReactNode } from "react";
import { AreaChart, Avatar, Badge, Button, Card, Mark, Skel, fadeFoot, muted, text, v, type State } from "./kit";

/*
 * Dashboard template — after the reference: a skeleton sidebar with one real active
 * item, a list column, and a table. Real words only where the eye lands.
 */

const icon = (size = 16): CSSProperties => ({ width: size, height: size, flexShrink: 0, color: v("color-muted-foreground") });

const PROJECTS = [
  { name: "Spring launch", count: 24, active: true },
  { name: "Website refresh", count: 18 },
  { name: "Onboarding flow", count: 9 },
];

const ROWS: Array<{ task: string; status: [State, string]; owner: string; step: number; due: string }> = [
  { task: "Finalise pricing page copy", status: ["success", "Done"], owner: "Ada", step: 200, due: "Mar 4" },
  { task: "Hero illustration, round two", status: ["info", "In review"], owner: "Kofi", step: 300, due: "Mar 6" },
  { task: "Email sequence for waitlist", status: ["warning", "At risk"], owner: "Mei", step: 100, due: "Mar 7" },
  { task: "Checkout error states", status: ["destructive", "Blocked"], owner: "Tunde", step: 200, due: "Mar 8" },
  { task: "Launch-day social kit", status: ["info", "In review"], owner: "Lena", step: 300, due: "Mar 10" },
  { task: "Press one-pager", status: ["success", "Done"], owner: "Ada", step: 200, due: "Mar 11" },
  { task: "Customer story: Northfield", status: ["warning", "At risk"], owner: "Kofi", step: 300, due: "Mar 12" },
  { task: "Changelog post", status: ["success", "Done"], owner: "Mei", step: 100, due: "Mar 14" },
  { task: "In-app announcement", status: ["info", "In review"], owner: "Lena", step: 300, due: "Mar 15" },
];

function NavGroup({ label, items, active }: { label?: string; items: number[]; active?: { at: number; text: string } }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
      {label ? (
        <span style={{ ...text("body-xs"), ...muted, padding: `${v("spacing-xs")} ${v("spacing-sm")}` }}>{label}</span>
      ) : (
        <span style={{ padding: `${v("spacing-sm")} ${v("spacing-sm")}` }}>
          <Skel w={44} h={6} />
        </span>
      )}
      {items.map((w, i) =>
        active && active.at === i ? (
          <span
            key={i}
            className="tc-press"
            style={{
              ...text("body-sm"),
              display: "flex",
              alignItems: "center",
              gap: v("spacing-sm"),
              padding: `${v("spacing-xs")} ${v("spacing-sm")}`,
              borderRadius: v("radius-field"),
              background: v("color-neutral-100"),
              color: v("color-foreground"),
            }}
          >
            <LayoutGrid style={{ ...icon(16), color: v("color-foreground") }} />
            {active.text}
          </span>
        ) : (
          <span key={i} style={{ display: "flex", alignItems: "center", gap: v("spacing-sm"), padding: `${v("spacing-xs")} ${v("spacing-sm")}`, height: 32 }}>
            <Skel w={16} h={16} style={{ borderRadius: v("radius-sm") }} />
            <Skel w={w} />
          </span>
        ),
      )}
    </div>
  );
}

function IconButton({ children }: { children: ReactNode }) {
  return (
    <span
      className="tc-press"
      style={{
        width: 32,
        height: 32,
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        borderRadius: v("button-radius"),
        border: `1px solid ${v("color-border")}`,
        background: v("color-background"),
      }}
    >
      {children}
    </span>
  );
}

function Stat({ label, value, delta, state, points, id }: { label: string; value: string; delta: string; state: State; points?: number[]; id: string }) {
  return (
    <Card style={{ flex: 1 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <span style={{ ...text("body-sm"), ...muted }}>{label}</span>
        <Badge state={state}>{delta}</Badge>
      </div>
      <span style={{ ...text("h3"), color: v("color-foreground"), fontVariantNumeric: "tabular-nums" }}>{value}</span>
      {points ? <AreaChart id={id} points={points} height={48} /> : <Skel w="60%" />}
    </Card>
  );
}

const cell: CSSProperties = { padding: `${v("spacing-md")} ${v("spacing-lg")}`, borderBottom: `1px solid ${v("color-border")}`, textAlign: "left", whiteSpace: "nowrap" };

export function Dashboard() {
  return (
    <div style={{ display: "flex", height: "100%", background: v("color-background"), color: v("color-foreground") }}>
      {/* Sidebar */}
      <aside style={{ width: 248, flexShrink: 0, display: "flex", flexDirection: "column", gap: v("spacing-lg"), padding: v("spacing-md"), background: v("color-surface"), borderRight: `1px solid ${v("color-border")}` }}>
        <span style={{ ...text("body-sm"), display: "flex", alignItems: "center", gap: v("spacing-sm"), padding: `${v("spacing-xs")} ${v("spacing-sm")}`, fontWeight: v("font-weight-medium") as CSSProperties["fontWeight"] }}>
          <Mark size={18} />
          Orbit Studio
          <ChevronDown style={{ ...icon(14), marginLeft: "auto" }} />
        </span>
        <NavGroup items={[64, 52]} />
        <NavGroup label="Workspace" items={[56, 80, 48]} active={{ at: 1, text: "Projects" }} />
        <NavGroup items={[72, 44, 60]} />
        <NavGroup items={[52, 68]} />
        <div style={{ marginTop: "auto", display: "flex", alignItems: "center", gap: v("spacing-sm"), padding: v("spacing-sm") }}>
          <Avatar name="Ada" size={24} step={300} />
          <Skel w={72} />
        </div>
      </aside>

      {/* Main */}
      <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column" }}>
        <header style={{ height: 56, flexShrink: 0, display: "flex", alignItems: "center", gap: v("spacing-md"), padding: `0 ${v("spacing-lg")}`, borderBottom: `1px solid ${v("color-border")}` }}>
          <PanelLeft style={icon(16)} />
          <Skel w={96} />
          <span style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: v("spacing-sm") }}>
            <span style={{ display: "flex", alignItems: "center", gap: v("spacing-sm"), width: 220, padding: `${v("input-padding-y")} ${v("input-padding-x")}`, border: `1px solid ${v("input-border")}`, borderRadius: v("input-radius"), ...text("body-sm"), ...muted }}>
              <Search style={icon(14)} />
              Search
            </span>
            <IconButton>
              <MessageSquare style={icon(16)} />
            </IconButton>
            <IconButton>
              <CircleHelp style={icon(16)} />
            </IconButton>
          </span>
        </header>

        <div style={{ flex: 1, minHeight: 0, display: "flex" }}>
          {/* List column */}
          <section style={{ width: 280, flexShrink: 0, borderRight: `1px solid ${v("color-border")}`, display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: `${v("spacing-lg")} ${v("spacing-lg")} ${v("spacing-md")}` }}>
              <h3 style={{ ...text("h5") }}>Projects</h3>
              <IconButton>
                <Plus style={icon(14)} />
              </IconButton>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 2, padding: `0 ${v("spacing-sm")}` }}>
              {PROJECTS.map((p) => (
                <span
                  key={p.name}
                  className="tc-press"
                  style={{
                    ...text("body-sm"),
                    display: "flex",
                    alignItems: "center",
                    gap: v("spacing-sm"),
                    padding: `${v("spacing-sm")} ${v("spacing-sm")}`,
                    borderRadius: v("radius-field"),
                    background: p.active ? v("color-neutral-100") : "transparent",
                    color: p.active ? v("color-foreground") : v("color-muted-foreground"),
                  }}
                >
                  <Folder style={{ ...icon(16), color: p.active ? v("color-accent") : v("color-muted-foreground") }} />
                  {p.name}
                  <span style={{ ...text("body-xs"), ...muted, marginLeft: "auto", fontVariantNumeric: "tabular-nums" }}>{p.count}</span>
                </span>
              ))}
              {[120, 96, 132].map((w, i) => (
                <span key={i} style={{ display: "flex", alignItems: "center", gap: v("spacing-sm"), padding: v("spacing-sm"), height: 36 }}>
                  <Skel w={16} h={16} style={{ borderRadius: v("radius-sm") }} />
                  <Skel w={w} />
                </span>
              ))}
            </div>
          </section>

          {/* Content */}
          <section style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: v("spacing-lg"), padding: v("spacing-xl"), overflow: "hidden" }}>
            <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: v("spacing-lg") }}>
              <div style={{ display: "flex", flexDirection: "column", gap: v("spacing-xs") }}>
                <span style={{ ...text("body-sm"), color: v("color-accent-text") }}>Spring launch</span>
                <h2 style={text("h3")}>Launch tracker</h2>
              </div>
              <span style={{ display: "flex", gap: v("spacing-sm") }}>
                <Button variant="secondary">Share</Button>
                <Button>
                  <Plus style={{ width: 14, height: 14 }} />
                  New task
                </Button>
              </span>
            </div>

            <div style={{ display: "flex", gap: v("spacing-lg") }}>
              <Stat id="d1" label="Tasks done" value="128" delta="+12%" state="success" points={[4, 6, 5, 8, 7, 10, 9, 13, 12, 15]} />
              <Stat id="d2" label="In review" value="23" delta="+4" state="info" points={[6, 5, 7, 6, 8, 7, 7, 9, 8, 9]} />
              <Stat id="d3" label="At risk" value="5" delta="−2" state="warning" points={[9, 8, 9, 7, 8, 6, 7, 5, 6, 5]} />
            </div>

            <Card inset={false} style={{ gap: 0, overflow: "hidden", flex: 1, minHeight: 0, ...fadeFoot(78) }}>
              <table style={{ width: "100%", borderCollapse: "collapse" }}>
                <thead>
                  <tr style={{ background: v("color-surface") }}>
                    {["Task", "Status", "Owner", "Due"].map((h) => (
                      <th key={h} style={{ ...cell, ...text("body-xs"), ...muted, fontWeight: v("font-weight-medium") as CSSProperties["fontWeight"] }}>
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {ROWS.map((r) => (
                    <tr key={r.task}>
                      <td style={{ ...cell, ...text("body-sm"), color: v("color-foreground") }}>{r.task}</td>
                      <td style={cell}>
                        <Badge state={r.status[0]}>{r.status[1]}</Badge>
                      </td>
                      <td style={{ ...cell, ...text("body-sm") }}>
                        <span style={{ display: "inline-flex", alignItems: "center", gap: v("spacing-sm") }}>
                          <Avatar name={r.owner} size={22} step={r.step} />
                          {r.owner}
                        </span>
                      </td>
                      <td style={{ ...cell, ...text("body-sm"), ...muted, fontVariantNumeric: "tabular-nums" }}>{r.due}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>
          </section>
        </div>
      </div>
    </div>
  );
}
