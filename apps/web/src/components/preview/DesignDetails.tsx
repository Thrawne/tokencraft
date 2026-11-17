"use client";

import type { ColorValue, DimensionValue, ResolvedToken } from "@tokencraft/core";
import { RAMP_STEPS, STATE_NAMES, generateSpacing } from "@tokencraft/core";
import {
  BookOpen,
  Box,
  Palette,
  Pencil,
  Ruler,
  Search,
  SquareDashed,
  StickyNote,
  Type,
} from "lucide-react";
import { useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { useBuilder, type Section as PanelSection } from "@/lib/store";
import { useSystem } from "@/lib/use-system";
import { Avatar, Badge, Button, muted, text, v } from "./kit";

/*
 * Design Details — laid out like the Claude Design System page: a sidebar of sections
 * with search, a cover (wordmark + colour mosaic) and readme, then one card per
 * foundation holding grouped token tables (mono name · preview/value · usage note).
 * Everything is drawn with the user's own tokens.
 */

const SECTIONS = [
  { id: "overview", label: "Overview", icon: BookOpen },
  { id: "colors", label: "Colors", icon: Palette, edit: "color" },
  { id: "typography", label: "Typography", icon: Type, edit: "type" },
  { id: "spacing", label: "Spacing", icon: Ruler, edit: "spacing" },
  { id: "radius", label: "Corner radius", icon: SquareDashed, edit: "radius" },
  { id: "components", label: "Components", icon: Box },
] as const satisfies ReadonlyArray<{ id: string; label: string; icon: unknown; edit?: PanelSection }>;

/** Single-line text that truncates with an ellipsis instead of wrapping. */
const oneLine: CSSProperties = { whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", minWidth: 0 };

const mono: CSSProperties = { fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace", fontSize: 13, lineHeight: "18px", letterSpacing: 0 };
const hexOf = (t?: ResolvedToken) => ((t?.value as ColorValue | undefined)?.hex ?? "").toUpperCase();
const pxOf = (t?: ResolvedToken) => (t?.value as DimensionValue | undefined)?.value ?? 0;
const cap = (s: string) => s[0]!.toUpperCase() + s.slice(1);

const ROLE_USAGE: Record<string, string> = {
  background: "Page background.",
  surface: "Sidebars, table headers and raised panels.",
  foreground: "Titles, body text and icons.",
  "muted-foreground": "Secondary text, captions and placeholders.",
  border: "Dividers and card edges.",
  input: "Form field borders.",
  ring: "Focus rings.",
  accent: "The one colour that means “you can act here”.",
  "accent-foreground": "Text on accent.",
  "accent-subtle": "Selected rows and tinted backgrounds.",
  "accent-text": "Links and accent text on light grounds.",
};
for (const s of STATE_NAMES) {
  ROLE_USAGE[s] = `${cap(s)} actions and icons.`;
  ROLE_USAGE[`${s}-foreground`] = `Text on ${s}.`;
  ROLE_USAGE[`${s}-subtle`] = `${cap(s)} badge and alert backgrounds.`;
  ROLE_USAGE[`${s}-text`] = `${cap(s)} text on its subtle background.`;
}
const RADIUS_USAGE: Record<string, string> = {
  none: "Tables and full-bleed media.",
  sm: "Chips, tooltips and checkboxes.",
  md: "Text fields, buttons and cards.",
  lg: "Modals and large surfaces.",
  full: "Pills, badges and avatars.",
};
const SPACING_USAGE: Record<string, string> = {
  "2xs": "Hairline offsets.",
  xs: "Icon to label.",
  sm: "Inside compact controls.",
  md: "Between related items.",
  lg: "Card gaps and form rows.",
  xl: "Card padding.",
  "2xl": "Between groups.",
  "3xl": "Between sections.",
  "4xl": "Page-level rhythm.",
};

/* ── Building blocks ─────────────────────────────────────────────── */

function Code({ children }: { children: ReactNode }) {
  return (
    <code style={{ ...mono, fontSize: 12, padding: "1px 6px", borderRadius: v("radius-sm"), background: v("color-neutral-100"), color: v("color-foreground") }}>
      {children}
    </code>
  );
}

function Note({ usage }: { usage?: string }) {
  if (!usage) return <span />;
  return (
    <span title={usage} aria-label={`Usage: ${usage}`} style={{ display: "inline-flex", color: v("color-warning-text") }}>
      <StickyNote style={{ width: 14, height: 14 }} />
    </span>
  );
}

/** A value shown in a quiet input-like pill, as on the reference page. */
function Pill({ children, unit, swatch }: { children: ReactNode; unit?: string; swatch?: string }) {
  return (
    <span style={{ ...mono, display: "inline-flex", alignItems: "center", gap: v("spacing-sm"), minWidth: 140, padding: `${v("spacing-xs")} ${v("spacing-sm")}`, borderRadius: v("radius-field"), background: v("color-neutral-100"), color: v("color-foreground") }}>
      {swatch && <span aria-hidden style={{ width: 14, height: 14, borderRadius: 4, background: swatch, boxShadow: "inset 0 0 0 1px rgb(0 0 0 / 0.12)", flexShrink: 0 }} />}
      <span style={{ flex: 1, ...oneLine }}>{children}</span>
      {unit && <span style={{ color: v("color-muted-foreground") }}>{unit}</span>}
    </span>
  );
}

/** One section: a large card with a title and an Edit action that opens its controls. */
function SectionCard({ id, title, edit, children }: { id: string; title: string; edit?: PanelSection; children: ReactNode }) {
  const setSection = useBuilder((s) => s.setSection);
  return (
    <section
      id={`dd-${id}`}
      style={{ scrollMarginTop: 24, background: v("color-background"), border: `1px solid ${v("color-border")}`, borderRadius: v("radius-lg"), overflow: "hidden" }}
    >
      <header style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: `${v("spacing-xl")} ${v("spacing-xl")} ${v("spacing-lg")}` }}>
        <h2 style={{ ...text("h2"), color: v("color-foreground") }}>{title}</h2>
        {edit && (
          <span onClick={() => setSection(edit)} style={{ cursor: "pointer" }}>
            <Button variant="secondary" size="sm">
              <Pencil style={{ width: 12, height: 12 }} />
              Edit
            </Button>
          </span>
        )}
      </header>
      <div style={{ display: "flex", flexDirection: "column", gap: v("spacing-xl"), paddingBottom: v("spacing-xl") }}>{children}</div>
    </section>
  );
}

/** A group table: header row (group name), column labels, then token rows. */
function Group({ name, columns, children }: { name?: string; columns: [string, string]; children: ReactNode }) {
  return (
    <div>
      {name && (
        <div style={{ ...text("body-md"), padding: `0 ${v("spacing-xl")} ${v("spacing-sm")}`, color: v("color-foreground"), fontWeight: v("font-weight-medium") as CSSProperties["fontWeight"] }}>
          {name}
        </div>
      )}
      <div style={{ display: "grid", gridTemplateColumns: "200px 1fr 40px", borderTop: `1px solid ${v("color-border")}` }}>
        {[...columns, ""].map((c, i) => (
          <span key={i} style={{ ...text("body-xs"), ...muted, padding: `${v("spacing-sm")} ${v("spacing-xl")}`, paddingLeft: i === 1 ? v("spacing-lg") : v("spacing-xl"), background: v("color-surface"), borderBottom: `1px solid ${v("color-border")}`, borderLeft: i === 1 ? `1px solid ${v("color-border")}` : undefined }}>
            {c}
          </span>
        ))}
        {children}
      </div>
    </div>
  );
}

function TokenRow({ name, usage, children }: { name: string; usage?: string; children: ReactNode }) {
  const cell: CSSProperties = { padding: `${v("spacing-md")} ${v("spacing-xl")}`, borderBottom: `1px solid ${v("color-border")}`, display: "flex", alignItems: "center", minWidth: 0 };
  return (
    <>
      <span title={name} style={{ ...cell, ...mono, color: v("color-foreground") }}>
        <span style={oneLine}>{name}</span>
      </span>
      <span style={{ ...cell, paddingLeft: v("spacing-lg"), borderLeft: `1px solid ${v("color-border")}`, flexDirection: "column", alignItems: "flex-start", gap: v("spacing-xs") }}>{children}</span>
      <span style={{ ...cell, padding: `${v("spacing-md")} ${v("spacing-md")}`, justifyContent: "center" }}>
        <Note usage={usage} />
      </span>
    </>
  );
}

/* ── Cover: wordmark + colour mosaic ─────────────────────────────── */

function Cover({ name, tagline }: { name: string; tagline: string }) {
  const tile = (bg: string, span = 1, rows = 1): CSSProperties => ({
    gridColumn: `span ${span}`,
    gridRow: `span ${rows}`,
    background: bg,
    borderRadius: v("radius-md"),
    boxShadow: "inset 0 0 0 1px rgb(0 0 0 / 0.05)",
  });
  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", alignItems: "center", gap: v("spacing-xl"), padding: v("spacing-xl"), borderBottom: `1px solid ${v("color-border")}`, background: v("color-surface"), minHeight: 260 }}>
      {/* Container query: the wordmark shrinks to fit its column, and only truncates past that. */}
      <div style={{ display: "flex", flexDirection: "column", gap: v("spacing-md"), minWidth: 0, containerType: "inline-size" }}>
        <span title={name} style={{ ...text("h1"), ...oneLine, fontSize: "clamp(36px, 15cqw, 72px)", lineHeight: 1.1, letterSpacing: "-0.03em", color: v("color-foreground") }}>{name}</span>
        <span title={tagline} style={{ ...text("body-sm"), ...oneLine, ...muted }}>{tagline}</span>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(6, 1fr)", gridAutoRows: 44, gap: 6 }}>
        <span style={tile(v("color-accent"), 2, 2)} />
        <span style={tile(v("color-background"), 2)} />
        <span style={tile(v("color-info"), 2, 2)} />
        <span style={tile(v("color-warning"), 1, 2)} />
        <span style={tile(v("color-destructive"))} />
        {[200, 100, 200, 300, 100].map((s, i) => (
          <span key={i} style={tile(`var(--color-neutral-${s})`, i === 4 ? 2 : 1)} />
        ))}
        {[300, 100, 200, 100, 200].map((s, i) => (
          <span key={`b${i}`} style={tile(`var(--color-neutral-${s})`, i === 0 ? 2 : 1)} />
        ))}
      </div>
    </div>
  );
}

/* ── Page ────────────────────────────────────────────────────────── */

export function DesignDetails() {
  const config = useBuilder((s) => s.config);
  const { resolved, contrast } = useSystem();
  const [active, setActive] = useState<string>("overview");
  const [query, setQuery] = useState("");
  const root = useRef<HTMLDivElement>(null);
  const t = config.typography;
  const name = useBuilder((s) => s.system?.name) ?? "Untitled";

  const go = (id: string) => {
    setActive(id);
    root.current?.querySelector(`#dd-${id}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const roles = useMemo(
    () => [...resolved.values()].filter((r) => r.path.startsWith("semantic.color.")).map((r) => r.path.slice("semantic.color.".length)),
    [resolved],
  );
  const typeStyles = [...resolved.values()].filter((r) => r.path.startsWith("semantic.typography."));
  const scale = generateSpacing(config.spacing);
  const failing = contrast.filter((c) => !c.passes).length;
  const q = query.trim().toLowerCase();
  const sections = SECTIONS.filter((s) => !q || s.label.toLowerCase().includes(q));

  const typeRow = (r: ResolvedToken) => {
    const n = r.path.split(".").pop()!;
    const val = r.value as { fontSize: DimensionValue; fontWeight: number; fontFamily: string[] };
    return (
      <TokenRow key={n} name={n} usage={n.startsWith("h") ? "Headings and titles." : "Running text and UI labels."}>
        <span style={{ ...text(n as never), color: v("color-foreground"), whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", maxWidth: "100%" }}>
          The quick brown fox jumps over the lazy dog
        </span>
        <Pill>
          {val.fontFamily[0]} · {val.fontSize.value} · {val.fontWeight}
        </Pill>
      </TokenRow>
    );
  };

  return (
    <div ref={root} style={{ display: "flex", minHeight: "100%", background: v("color-surface"), color: v("color-foreground") }}>
      {/* Sidebar */}
      <nav aria-label="Design system sections" style={{ width: 220, flexShrink: 0, position: "sticky", top: 0, alignSelf: "flex-start", height: "calc(100vh - 143px)" /* canvas height: viewport − header (67) − tab bar (64) − bottom gutter (10) − borders */, display: "flex", flexDirection: "column", gap: 2, padding: v("spacing-md"), borderRight: `1px solid ${v("color-border")}`, background: v("color-background") }}>
        <label style={{ ...text("body-sm"), display: "flex", alignItems: "center", gap: v("spacing-sm"), padding: `${v("spacing-xs")} ${v("spacing-sm")}`, borderRadius: v("radius-field"), background: v("color-neutral-100"), marginBottom: v("spacing-sm"), ...muted }}>
          <Search style={{ width: 14, height: 14, flexShrink: 0 }} />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search"
            aria-label="Search sections"
            style={{ all: "unset", flex: 1, minWidth: 0, color: v("color-foreground") }}
          />
        </label>
        {sections.map((s) => {
          const Icon = s.icon;
          const on = active === s.id;
          return (
            <button
              key={s.id}
              onClick={() => go(s.id)}
              aria-current={on ? "true" : undefined}
              className="tc-press"
              style={{
                ...text("body-sm"),
                display: "flex",
                alignItems: "center",
                gap: v("spacing-sm"),
                padding: `${v("spacing-xs")} ${v("spacing-sm")}`,
                borderRadius: v("radius-field"),
                border: 0,
                cursor: "pointer",
                textAlign: "left",
                background: on ? v("color-neutral-100") : "transparent",
                color: on ? v("color-foreground") : v("color-muted-foreground"),
              }}
            >
              <Icon style={{ width: 14, height: 14, flexShrink: 0 }} />
              {s.label}
            </button>
          );
        })}
      </nav>

      {/* Content */}
      <div style={{ flex: 1, minWidth: 0, display: "flex", justifyContent: "center", padding: `${v("spacing-xl")} ${v("spacing-xl")} 96px` }}>
        <div style={{ width: "100%", maxWidth: 880, display: "flex", flexDirection: "column", gap: v("spacing-xl") }}>
          {/* Overview: cover + readme */}
          <section id="dd-overview" style={{ scrollMarginTop: 24, background: v("color-background"), border: `1px solid ${v("color-border")}`, borderRadius: v("radius-lg"), overflow: "hidden" }}>
            <Cover name={name} tagline={`A ${config.spacing.base}pt system in ${t.headingFamily}, built from one accent.`} />
            <div style={{ display: "flex", flexDirection: "column", gap: v("spacing-lg"), padding: v("spacing-xl"), maxWidth: 680 }}>
              <p style={{ ...text("body-md"), ...muted }}>
                {name} is a calm, neutral-first system: almost everything is greyscale, and colour is spent on one interactive accent and four feedback states. Line-heights sit on the {config.spacing.base}pt grid and nested corners stay concentric.
              </p>
              <h3 style={{ ...text("h5"), color: v("color-foreground") }}>Visual foundations</h3>
              <ul style={{ ...text("body-sm"), ...muted, margin: 0, paddingLeft: 20, display: "flex", flexDirection: "column", gap: v("spacing-sm") }}>
                <li>
                  <strong style={{ color: v("color-foreground") }}>Ground</strong> is <Code>background</Code>; sidebars and table headers sit on <Code>surface</Code> with a <Code>border</Code> edge.
                </li>
                <li>
                  <strong style={{ color: v("color-foreground") }}>Text</strong> uses <Code>foreground</Code> for titles and body, <Code>muted-foreground</Code> for captions.
                </li>
                <li>
                  <strong style={{ color: v("color-foreground") }}>Accent</strong> ({hexOf(resolved.get("semantic.color.accent"))}) is the only colour that means “you can act here”. Text on it is <Code>accent-foreground</Code>.
                </li>
                <li>
                  <strong style={{ color: v("color-foreground") }}>Status</strong> always pairs a word with colour: <Badge state="success">Done</Badge> <Badge state="warning">At risk</Badge> <Badge state="destructive">Blocked</Badge>
                </li>
                <li>
                  <strong style={{ color: v("color-foreground") }}>Contrast</strong>: {failing ? `${failing} colour pairs fall below AA — see Colors.` : "every text pair passes WCAG AA."}
                </li>
              </ul>
            </div>
          </section>

          {/* Colors */}
          <SectionCard id="colors" title="Colors" edit="color">
            <Group name="Roles" columns={["Name", "Light"]}>
              {roles.map((r) => {
                const hex = hexOf(resolved.get(`semantic.color.${r}`));
                return (
                  <TokenRow key={r} name={r} usage={ROLE_USAGE[r]}>
                    <Pill swatch={`var(--color-${r})`}>{hex}</Pill>
                  </TokenRow>
                );
              })}
            </Group>
            {["accent", "neutral", ...STATE_NAMES].map((ramp) => (
              <Group key={ramp} name={cap(ramp)} columns={["Name", "Light"]}>
                {RAMP_STEPS.map((step) => (
                  <TokenRow key={step} name={`${ramp}-${step}`}>
                    <Pill swatch={`var(--color-${ramp}-${step})`}>{hexOf(resolved.get(`primitive.color.${ramp}.${step}`))}</Pill>
                  </TokenRow>
                ))}
              </Group>
            ))}
          </SectionCard>

          {/* Typography */}
          <SectionCard id="typography" title="Typography" edit="type">
            {t.headings && (
              <Group name="Titles" columns={["Name", "Preview"]}>
                {typeStyles.filter((r) => /\.h\d$/.test(r.path)).map(typeRow)}
              </Group>
            )}
            <Group name="Text" columns={["Name", "Preview"]}>
              {typeStyles.filter((r) => !/\.h\d$/.test(r.path)).map(typeRow)}
            </Group>
          </SectionCard>

          {/* Spacing */}
          <SectionCard id="spacing" title="Spacing" edit="spacing">
            <Group name="Roles" columns={["Name", "Value"]}>
              {Object.keys(SPACING_USAGE)
                .filter((k) => resolved.has(`semantic.spacing.${k}`))
                .map((k) => {
                  const px = pxOf(resolved.get(`semantic.spacing.${k}`));
                  return (
                    <TokenRow key={k} name={`spacing-${k}`} usage={SPACING_USAGE[k]}>
                      <span style={{ display: "flex", alignItems: "center", gap: v("spacing-md") }}>
                        <Pill unit="px">{px}</Pill>
                        <span style={{ height: 10, width: px, borderRadius: 2, background: v("color-accent-200") }} />
                      </span>
                    </TokenRow>
                  );
                })}
            </Group>
            <Group name="Steps" columns={["Name", "Value"]}>
              {[...scale, "full" as const].map((s) => (
                <TokenRow key={s} name={`space-${s}`}>
                  <Pill unit="px">{s === "full" ? 999 : s}</Pill>
                </TokenRow>
              ))}
            </Group>
          </SectionCard>

          {/* Corner radius */}
          <SectionCard id="radius" title="Corner radius" edit="radius">
            <Group columns={["Name", "Value"]}>
              {(["none", "sm", "md", "lg", "full"] as const).map((r) => (
                <TokenRow key={r} name={`radius-${r}`} usage={RADIUS_USAGE[r]}>
                  <span style={{ display: "flex", alignItems: "center", gap: v("spacing-md") }}>
                    <span aria-hidden style={{ width: 28, height: 28, borderRadius: `var(--radius-${r})`, border: `1.5px solid ${v("color-accent")}`, background: v("color-accent-subtle") }} />
                    <Pill unit="px">{pxOf(resolved.get(`primitive.radius.${r}`))}</Pill>
                  </span>
                </TokenRow>
              ))}
            </Group>
          </SectionCard>

          {/* Components */}
          <SectionCard id="components" title="Components">
            <Group columns={["Name", "Preview"]}>
              <TokenRow name="Button" usage="Primary for the one main action; secondary and ghost for the rest.">
                <span style={{ display: "flex", gap: v("spacing-sm"), flexWrap: "wrap" }}>
                  <Button>Primary</Button>
                  <Button variant="secondary">Secondary</Button>
                  <Button variant="ghost">Ghost</Button>
                </span>
              </TokenRow>
              <TokenRow name="Badge" usage="Status: always a word, never colour alone.">
                <span style={{ display: "flex", gap: v("spacing-sm"), flexWrap: "wrap" }}>
                  <Badge state="success">Done</Badge>
                  <Badge state="info">In review</Badge>
                  <Badge state="warning">At risk</Badge>
                  <Badge state="destructive">Blocked</Badge>
                  <Badge state="neutral">Draft</Badge>
                </span>
              </TokenRow>
              <TokenRow name="Avatar">
                <span style={{ display: "flex", gap: v("spacing-sm"), alignItems: "center" }}>
                  {[100, 200, 300, 500].map((s, i) => (
                    <Avatar key={s} name={"AKML"[i]!} size={[20, 24, 28, 32][i]} step={s} />
                  ))}
                </span>
              </TokenRow>
              <TokenRow name="Field" usage="Label above, helper text below.">
                <span style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: v("spacing-md"), width: "100%" }}>
                  {[
                    ["Project name", "Spring launch"],
                    ["Owner", "Ada Lovelace"],
                  ].map(([l, val]) => (
                    <span key={l} style={{ display: "flex", flexDirection: "column", gap: 2, padding: `${v("input-padding-y")} ${v("input-padding-x")}`, border: `1px solid ${v("input-border")}`, borderRadius: v("input-radius"), background: v("color-background") }}>
                      <span style={{ ...text("body-xs"), ...muted }}>{l}</span>
                      <span style={{ ...text("body-sm"), color: v("color-foreground") }}>{val}</span>
                    </span>
                  ))}
                </span>
              </TokenRow>
              <TokenRow name="Search">
                <span style={{ ...text("body-sm"), ...muted, display: "flex", alignItems: "center", gap: v("spacing-sm"), width: 280, padding: `${v("input-padding-y")} ${v("input-padding-x")}`, border: `1px solid ${v("input-border")}`, borderRadius: v("input-radius") }}>
                  <Search style={{ width: 14, height: 14 }} />
                  Search projects
                </span>
              </TokenRow>
              <TokenRow name="Link">
                <a href="#" onClick={(e) => e.preventDefault()} style={{ ...text("body-md"), color: t.link.enabled ? v("link-color") : "inherit", textDecorationLine: "underline", textDecorationStyle: t.link.underline, textUnderlineOffset: 3 }}>
                  Read the changelog
                </a>
              </TokenRow>
            </Group>
          </SectionCard>
        </div>
      </div>
    </div>
  );
}
