"use client";

import { SysIcon } from "./SysIcon";
import { useState, type CSSProperties, type ReactNode } from "react";
import { PersonaCell, StatusBadge } from "./Dashboard";
import { muted, text, v } from "./kit";
import { useFrame } from "./ScaledFrame";

/*
 * Components board — rebuilt from the TokenCraft Figma design (file 92PtXj…, node 1021:25867).
 * Every colour, radius, padding, gap and text style reads a token, so each component
 * repaints the moment the system changes.
 */

const medium = v("font-weight-medium") as CSSProperties["fontWeight"];
const semibold = v("font-weight-semibold") as CSSProperties["fontWeight"];
const ico = (size = 16, color = "currentColor"): CSSProperties => ({ width: size, height: size, flexShrink: 0, color });
/** Single-line text that truncates with an ellipsis instead of wrapping. */
const oneLine: CSSProperties = { whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", minWidth: 0 };

/* ── Primitives ─────────────────────────────────────────────────── */

function Card({ title, desc, children, style, bleed }: { title?: string; desc?: string; children: ReactNode; style?: CSSProperties; bleed?: ReactNode }) {
  return (
    <section
      style={{
        background: v("color-background"),
        border: `1px solid ${v("card-border")}`, boxShadow: v("card-shadow"),
        borderRadius: v("radius-lg"),
        padding: `${v("card-padding")} 0`,
        display: "flex",
        flexDirection: "column",
        gap: v("card-padding"),
        overflow: "hidden",
        ...style,
      }}
    >
      {(title || desc) && (
        <header style={{ display: "flex", flexDirection: "column", gap: v("spacing-xs"), padding: `0 ${v("card-padding")}` }}>
          {title && <h3 style={{ ...text("h5"), fontWeight: semibold, color: v("color-foreground") }}>{title}</h3>}
          {desc && <p style={{ ...text("body-sm"), ...muted }}>{desc}</p>}
        </header>
      )}
      {children && <div style={{ display: "flex", flexDirection: "column", gap: v("card-padding"), padding: `0 ${v("card-padding")}` }}>{children}</div>}
      {bleed}
    </section>
  );
}

function Label({ children }: { children: ReactNode }) {
  return <span style={{ ...text("body-sm"), fontWeight: medium, ...muted }}>{children}</span>;
}

function Input({ value, placeholder, multiline, style, icon }: { value?: string; placeholder?: string; multiline?: boolean; style?: CSSProperties; icon?: ReactNode }) {
  return (
    <div
      style={{
        ...text("body-sm"),
        fontWeight: medium,
        display: "flex",
        alignItems: multiline ? "flex-start" : "center",
        gap: v("spacing-sm"),
        minHeight: multiline ? 64 : undefined,
        padding: `${v("input-padding-y")} ${v("input-padding-x")}`,
        border: `1px solid ${v("input-border")}`,
        borderRadius: v("input-radius"),
        background: v("color-background"),
        color: value ? v("color-foreground") : v("color-muted-foreground"),
        ...style,
      }}
    >
      {icon}
      <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", flex: 1 }}>{value ?? placeholder}</span>
    </div>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: v("spacing-md"), flex: 1, minWidth: 0 }}>
      <Label>{label}</Label>
      {children}
    </div>
  );
}

function Btn({
  children,
  kind = "outline",
  full,
  onClick,
  style,
}: {
  children: ReactNode;
  kind?: "primary" | "outline" | "dark";
  full?: boolean;
  onClick?: () => void;
  style?: CSSProperties;
}) {
  const look: CSSProperties =
    kind === "primary"
      ? { background: v("color-accent"), color: v("color-accent-foreground"), border: "1px solid transparent" }
      : kind === "dark"
        ? { background: v("color-foreground"), color: v("color-background"), border: "1px solid transparent" }
        : { background: v("color-background"), color: v("color-foreground"), border: `1px solid ${v("color-border")}` };
  return (
    <button
      className="tc-sys-press"
      onClick={onClick}
      style={{
        ...text("body-sm"),
        fontWeight: medium,
        height: 32,
        padding: `0 ${v("spacing-md")}`,
        borderRadius: v("button-radius"),
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        gap: v("spacing-sm"),
        width: full ? "100%" : undefined,
        cursor: "pointer",
        whiteSpace: "nowrap",
        ...look,
        ...style,
      }}
    >
      {children}
    </button>
  );
}

function Checkbox({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <label style={{ display: "flex", alignItems: "center", gap: v("spacing-sm"), cursor: "pointer", ...text("body-sm"), fontWeight: medium, color: v("color-foreground") }}>
      <button
        role="checkbox"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        style={{
          width: 16,
          height: 16,
          borderRadius: v("radius-sm"),
          border: `1px solid ${checked ? v("color-accent") : v("color-border")}`,
          background: checked ? v("color-accent") : "transparent",
          color: v("color-accent-foreground"),
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          padding: 0,
          cursor: "pointer",
          transition: "background-color var(--transition-feedback), border-color var(--transition-feedback)",
        }}
      >
        {checked && <SysIcon name="check" style={ico(12)} strokeWidth={3} />}
      </button>
      {label}
    </label>
  );
}

function Radio({ checked }: { checked: boolean }) {
  return (
    <span style={{ width: 16, height: 16, flexShrink: 0, borderRadius: v("radius-full"), border: `1px solid ${checked ? v("color-accent") : v("color-border")}`, display: "inline-flex", alignItems: "center", justifyContent: "center" }}>
      {checked && <span style={{ width: 8, height: 8, borderRadius: v("radius-full"), background: v("color-accent") }} />}
    </span>
  );
}

function Switch({ on, onChange }: { on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      role="switch"
      aria-checked={on}
      onClick={() => onChange(!on)}
      style={{ width: 36, height: 20, flexShrink: 0, borderRadius: v("radius-full"), background: on ? v("color-accent") : v("color-neutral-200"), border: 0, padding: 2, cursor: "pointer", position: "relative", transition: "background-color var(--transition-feedback)" }}
    >
      <span style={{ position: "absolute", top: 2, left: 2, width: 16, height: 16, borderRadius: v("radius-full"), background: v("color-background"), transform: `translateX(${on ? 16 : 0}px)`, transition: "transform var(--transition-move)" }} />
    </button>
  );
}

function Avatar({ letter, size = 32 }: { letter: string; size?: number }) {
  return (
    <span style={{ width: size, height: size, flexShrink: 0, borderRadius: v("radius-full"), background: v("color-neutral-100"), color: v("color-foreground"), display: "inline-flex", alignItems: "center", justifyContent: "center", ...text("body-sm"), fontWeight: medium }}>
      {letter}
    </span>
  );
}

/** A role picker that opens a menu: it arrives with the system's enter transition and leaves with exit. */
function RoleSelect({ initial }: { initial: string }) {
  const [role, setRole] = useState(initial);
  const [open, setOpen] = useState(false);
  return (
    <span style={{ position: "relative" }} onBlur={(e) => !e.currentTarget.contains(e.relatedTarget as Node) && setOpen(false)}>
      <Btn style={{ gap: v("spacing-xs") }} onClick={() => setOpen((o) => !o)}>
        {role}
        <SysIcon name="chevron-down" style={ico(14, v("color-muted-foreground"))} />
      </Btn>
      <span
        role="menu"
        className="tc-sys-pop"
        data-open={open}
        style={{
          position: "absolute",
          right: 0,
          top: "calc(100% + 4px)",
          zIndex: 5,
          display: "flex",
          flexDirection: "column",
          minWidth: 132,
          padding: v("spacing-xs"),
          borderRadius: v("radius-md"),
          border: `1px solid ${v("color-border")}`,
          background: v("color-background"),
          boxShadow: v("shadow-dropdown"),
        }}
      >
        {["Can edit", "Can view", "Remove"].map((r) => (
          <button
            key={r}
            role="menuitem"
            tabIndex={open ? 0 : -1}
            className="tc-sys-press"
            onClick={() => (r !== "Remove" && setRole(r), setOpen(false))}
            style={{
              ...text("body-sm"),
              textAlign: "left",
              padding: `${v("spacing-xs")} ${v("spacing-sm")}`,
              borderRadius: v("radius-sm"),
              border: 0,
              cursor: "pointer",
              background: r === role ? v("color-surface") : "transparent",
              color: r === "Remove" ? v("color-destructive-text") : v("color-foreground"),
            }}
          >
            {r}
          </button>
        ))}
      </span>
    </span>
  );
}

/** Smooth line through points, optional markers; coordinates in a 0–100 × 0–100 box. */
function Line({ pts, color, marker, width = 2 }: { pts: Array<[number, number]>; color: string; marker?: "ring" | "dot"; width?: number }) {
  const d = pts.reduce((acc, [x, y], i) => {
    if (i === 0) return `M${x},${y}`;
    const [px, py] = pts[i - 1]!;
    const cx = (px + x) / 2;
    return `${acc} C${cx},${py} ${cx},${y} ${x},${y}`;
  }, "");
  return (
    <>
      <path d={d} fill="none" stroke={color} strokeWidth={width} vectorEffect="non-scaling-stroke" />
      {marker &&
        pts.map(([x, y], i) => (
          <ellipse
            key={i}
            cx={x}
            cy={y}
            rx="0.9"
            ry="2.2"
            fill={marker === "ring" ? "var(--color-background)" : color}
            stroke={color}
            strokeWidth={marker === "ring" ? 2 : 0}
            vectorEffect="non-scaling-stroke"
          />
        ))}
    </>
  );
}

/* ── Left column ────────────────────────────────────────────────── */

function TotalRevenue() {
  const pts: Array<[number, number]> = [[2, 62], [16, 48], [30, 66], [44, 70], [58, 74], [72, 64], [86, 58], [100, 8]];
  return (
    <Card>
      <div style={{ display: "flex", flexDirection: "column", gap: v("spacing-xs") }}>
        <span style={{ ...text("body-sm"), fontWeight: medium, ...muted }}>Total Revenue</span>
        <span style={{ ...text("h2"), fontWeight: semibold, color: v("color-foreground"), fontVariantNumeric: "tabular-nums" }}>$15,231.89</span>
        <span style={{ ...text("body-sm"), fontWeight: medium, ...muted }}>+20.1% from last month</span>
      </div>
      <svg viewBox="-2 -4 104 108" preserveAspectRatio="none" style={{ width: "80%", height: 90 }} aria-hidden>
        <Line pts={pts} color="var(--color-accent)" marker="ring" />
      </svg>
    </Card>
  );
}

function UpgradeSubscription() {
  const [plan, setPlan] = useState<"starter" | "pro">("starter");
  const [terms, setTerms] = useState(false);
  const [emails, setEmails] = useState(true);
  const planCard = (id: "starter" | "pro", title: string, sub: string) => (
    <button
      onClick={() => setPlan(id)}
      style={{
        flex: 1,
        display: "flex",
        gap: v("spacing-md"),
        alignItems: "flex-start",
        textAlign: "left",
        padding: v("spacing-md"),
        border: `1px solid ${plan === id ? v("color-accent-200") : v("color-border")}`,
        borderRadius: v("radius-field"),
        background: plan === id ? v("color-accent-50") : "transparent",
        cursor: "pointer",
      }}
    >
      <Radio checked={plan === id} />
      <span style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: v("spacing-xs") }}>
        <span style={{ ...text("body-sm"), ...oneLine, fontWeight: medium, color: v("color-foreground") }} title={title}>{title}</span>
        <span style={{ ...text("body-xs"), ...oneLine, color: v("color-foreground") }} title={sub}>{sub}</span>
      </span>
    </button>
  );
  return (
    <Card title="Upgrade your subscription" desc="You are currently on the free plan. Upgrade to the pro plan to get access to all features.">
      <div style={{ display: "flex", gap: v("spacing-md") }}>
        <Field label="Name">
          <Input value="EvilRabbit" />
        </Field>
        <Field label="Email">
          <Input value="m@example.com" />
        </Field>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: v("spacing-sm") }}>
        <span style={{ ...text("body-sm"), fontWeight: medium, color: v("color-foreground") }}>Card Number</span>
        <div style={{ display: "flex", gap: v("spacing-sm") }}>
          <Input value="1234 1234 1234 1234" style={{ flex: 1 }} />
          <Input placeholder="MM/YY" style={{ width: 80 }} />
          <Input placeholder="CVV" style={{ width: 60 }} />
        </div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: v("spacing-md") }}>
        <span style={{ ...text("body-sm"), fontWeight: medium, color: v("color-foreground") }}>Plan</span>
        <span style={{ ...text("body-sm"), color: v("color-foreground") }}>Select the plan that best fits your needs.</span>
        <div style={{ display: "flex", gap: v("spacing-sm") }}>
          {planCard("starter", "Starter Plan", "Perfect for small businesses.")}
          {planCard("pro", "Pro Plan", "More features and storage")}
        </div>
      </div>
      <Field label="Notes">
        <Input placeholder="I need help with..." multiline />
      </Field>
      <div style={{ display: "flex", flexDirection: "column", gap: v("spacing-md") }}>
        <Checkbox checked={terms} onChange={setTerms} label="I agree to the terms and conditions" />
        <Checkbox checked={emails} onChange={setEmails} label="Allow us to send you emails" />
      </div>
      <div style={{ display: "flex", justifyContent: "space-between" }}>
        <Btn>Cancel</Btn>
        <Btn kind="primary">Upgrade Plan</Btn>
      </div>
    </Card>
  );
}

function TeamMembers() {
  const people: Array<[string, string, string, string]> = [
    ["O", "Olivia Martin", "m@example.com", "Owner"],
    ["I", "Isabella Nguyen", "b@example.com", "Developer"],
    ["E", "Ethan Thompson", "e@example.com", "Billing"],
  ];
  return (
    <Card title="Team Members" desc="Invite your team members to collaborate.">
      <div style={{ display: "flex", flexDirection: "column", gap: v("spacing-lg") }}>
        {people.map(([l, n, e, role]) => (
          <div key={n} style={{ display: "flex", alignItems: "center", gap: v("spacing-md") }}>
            <Avatar letter={l} />
            <span style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column" }}>
              <span style={{ ...text("body-sm"), ...oneLine, fontWeight: medium, color: v("color-foreground") }}>{n}</span>
              <span style={{ ...text("body-xs"), ...oneLine, ...muted }}>{e}</span>
            </span>
            <RoleSelect initial={role} />
          </div>
        ))}
      </div>
    </Card>
  );
}

function CookieSettings() {
  const [necessary, setNecessary] = useState(true);
  const [functional, setFunctional] = useState(false);
  const row = (title: string, sub: string, on: boolean, set: (v: boolean) => void) => (
    <div style={{ display: "flex", alignItems: "center", gap: v("spacing-xl") }}>
      <span style={{ flex: 1, display: "flex", flexDirection: "column", gap: v("spacing-xs") }}>
        <span style={{ ...text("body-sm"), fontWeight: medium, color: v("color-foreground") }}>{title}</span>
        <span style={{ ...text("body-xs"), ...muted }}>{sub}</span>
      </span>
      <Switch on={on} onChange={set} />
    </div>
  );
  return (
    <Card title="Cookie Settings" desc="Manage your cookie settings here.">
      {row("Strictly Necessary", "These cookies are essential in order to use the website and use its features.", necessary, setNecessary)}
      {row("Functional Cookies", "These cookies allow the website to provide personalized functionality.", functional, setFunctional)}
      <Btn full>Save preferences</Btn>
    </Card>
  );
}

function CreateAccount() {
  return (
    <Card title="Create an account" desc="Enter your email below to create your account">
      <div style={{ display: "flex", gap: v("spacing-md") }}>
        <Btn style={{ flex: 1 }}>
          <SysIcon name="circle" style={ico(14)} /> Github
        </Btn>
        <Btn style={{ flex: 1 }}>
          <SysIcon name="circle" style={ico(14)} /> Google
        </Btn>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: v("spacing-md") }}>
        <span style={{ flex: 1, height: 1, background: v("color-border") }} />
        <span style={{ ...text("body-xs"), whiteSpace: "nowrap", textTransform: "uppercase", letterSpacing: "0.04em", ...muted }}>Or continue with</span>
        <span style={{ flex: 1, height: 1, background: v("color-border") }} />
      </div>
      <Field label="Email">
        <Input placeholder="m@example.com" />
      </Field>
      <Field label="Password">
        <Input value="••••••••••" />
      </Field>
      <Btn kind="primary" full>
        Create account
      </Btn>
    </Card>
  );
}

function Chat() {
  const msgs: Array<[boolean, string]> = [
    [false, "Hi, how can I help you today?"],
    [true, "Hey, I'm having trouble with my account."],
    [false, "What seems to be the problem?"],
    [true, "I can't log in."],
  ];
  return (
    <Card>
      <div style={{ display: "flex", alignItems: "center", gap: v("spacing-md") }}>
        <Avatar letter="E" />
        <span style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column" }}>
          <span style={{ ...text("body-sm"), ...oneLine, fontWeight: medium, color: v("color-foreground") }}>Ethan Thompson</span>
          <span style={{ ...text("body-xs"), ...oneLine, ...muted }}>e@example.com</span>
        </span>
        <Btn style={{ width: 32, padding: 0, borderRadius: v("radius-full") }}>
          <SysIcon name="plus" style={ico(16)} />
        </Btn>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: v("spacing-md") }}>
        {msgs.map(([me, m], i) => (
          <span
            key={i}
            style={{
              ...text("body-sm"),
              fontWeight: medium,
              alignSelf: me ? "flex-end" : "flex-start",
              maxWidth: "75%",
              padding: `${v("spacing-sm")} ${v("spacing-md")}`,
              borderRadius: v("radius-lg"),
              background: me ? v("color-accent") : v("color-neutral-100"),
              color: me ? v("color-accent-foreground") : v("color-foreground"),
            }}
          >
            {m}
          </span>
        ))}
      </div>
      <div style={{ display: "flex", gap: v("spacing-sm") }}>
        <Input placeholder="Type your message..." style={{ flex: 1 }} />
        <Btn kind="primary" style={{ width: 38, height: 38, padding: 0 }}>
          <SysIcon name="send" style={ico(16)} />
        </Btn>
      </div>
    </Card>
  );
}

function RepoCard() {
  return (
    <Card>
      <div style={{ display: "flex", alignItems: "flex-start", gap: v("spacing-lg") }}>
        <span style={{ flex: 1, display: "flex", flexDirection: "column", gap: v("spacing-xs") }}>
          <span style={{ ...text("h6"), ...oneLine, fontWeight: semibold, color: v("color-foreground") }}>tokencraft</span>
          <span style={{ ...text("body-sm"), ...muted }}>A visual editor for shadcn/ui components with beautiful, connected design tokens.</span>
        </span>
        <Btn>
          <SysIcon name="star" style={ico(14)} /> Star
        </Btn>
      </div>
      <div style={{ display: "flex", gap: v("spacing-xl"), whiteSpace: "nowrap", ...text("body-xs"), ...muted }}>
        <span style={{ display: "inline-flex", alignItems: "center", gap: v("spacing-xs") }}>
          <span style={{ width: 10, height: 10, borderRadius: v("radius-full"), background: v("color-accent") }} /> TypeScript
        </span>
        <span style={{ display: "inline-flex", alignItems: "center", gap: v("spacing-xs") }}>
          <SysIcon name="star" style={ico(12)} /> 20k
        </span>
        <span>Updated November 2026</span>
      </div>
    </Card>
  );
}

function DateRange() {
  return (
    <Card title="Date picker with range" desc="Select a date range.">
      <Input value="Jan 20, 2022 - Feb 09, 2022" icon={<SysIcon name="calendar" style={ico(16, v("color-muted-foreground"))} />} />
    </Card>
  );
}

/* ── Right column ───────────────────────────────────────────────── */

function MiniCalendar() {
  const [range, setRange] = useState<[number, number]>([5, 13]);
  const days = [...Array.from({ length: 30 }, (_, i) => i + 1), 1, 2, 3, 4, 5];
  const pick = (d: number, i: number) => {
    if (i >= 30) return;
    setRange(([a, b]) => (d < a || b !== a ? [d, d] : [a, d]));
  };
  return (
    <section style={{ width: 250, flexShrink: 0, background: v("color-background"), border: `1px solid ${v("card-border")}`, boxShadow: v("card-shadow"), borderRadius: v("radius-lg"), padding: v("spacing-lg"), display: "flex", flexDirection: "column", gap: v("spacing-md") }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <SysIcon name="chevron-left" style={ico(16, v("color-foreground"))} />
        <span style={{ ...text("body-sm"), whiteSpace: "nowrap", fontWeight: medium, color: v("color-foreground") }}>June 2025</span>
        <SysIcon name="chevron-right" style={ico(16, v("color-foreground"))} />
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", rowGap: v("spacing-sm"), textAlign: "center" }}>
        {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map((d) => (
          <span key={d} style={{ ...text("body-xs"), ...muted }}>
            {d}
          </span>
        ))}
        {days.map((d, i) => {
          const end = i < 30 && (d === range[0] || d === range[1]);
          const within = i < 30 && d > range[0] && d < range[1];
          return (
            <button
              key={i}
              onClick={() => pick(d, i)}
              className="tc-press"
              style={{
                ...text("body-sm"),
                fontWeight: medium,
                width: 32,
                height: 32,
                justifySelf: "center",
                border: 0,
                cursor: i < 30 ? "pointer" : "default",
                borderRadius: v("radius-full"),
                background: end ? v("color-accent") : "transparent",
                color: end ? v("color-accent-foreground") : within ? v("color-accent-text") : i >= 30 ? v("color-muted-foreground") : v("color-foreground"),
              }}
            >
              {d}
            </button>
          );
        })}
      </div>
    </section>
  );
}

function MoveGoal() {
  const [goal, setGoal] = useState(350);
  const bars = [100, 74, 49, 74, 49, 69, 46, 59, 74, 49, 69, 46, 87];
  const round: CSSProperties = { width: 28, height: 28, padding: 0, borderRadius: v("radius-full") };
  return (
    <section style={{ flex: 1, minWidth: 0, background: v("color-background"), border: `1px solid ${v("card-border")}`, boxShadow: v("card-shadow"), borderRadius: v("radius-lg"), padding: v("card-padding"), display: "flex", flexDirection: "column", gap: v("spacing-md") }}>
      <div style={{ display: "flex", flexDirection: "column", gap: v("spacing-xs") }}>
        <h3 style={{ ...text("body-md"), fontWeight: semibold, color: v("color-foreground") }}>Move Goal</h3>
        <p style={{ ...text("body-sm"), ...muted }}>Set your daily activity goal.</p>
      </div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: v("spacing-xl") }}>
        <Btn style={round} onClick={() => setGoal((g) => Math.max(0, g - 10))}>
          <SysIcon name="minus" style={ico(14)} />
        </Btn>
        <span style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
          <span style={{ ...text("h1"), fontWeight: semibold, color: v("color-foreground"), fontVariantNumeric: "tabular-nums" }}>{goal}</span>
          <span style={{ ...text("body-xs"), ...muted }}>Calories/day</span>
        </span>
        <Btn style={round} onClick={() => setGoal((g) => g + 10)}>
          <SysIcon name="plus" style={ico(14)} />
        </Btn>
      </div>
      <div style={{ display: "flex", alignItems: "flex-end", gap: v("spacing-sm"), height: 72 }}>
        {bars.map((h, i) => (
          <span key={i} style={{ flex: 1, height: `${Math.min(100, (h * goal) / 350)}%`, borderRadius: `${v("radius-sm")} ${v("radius-sm")} 0 0`, background: v("color-accent"), transition: "height var(--transition-move)" }} />
        ))}
      </div>
      <Btn kind="dark" full>
        Set Goal
      </Btn>
    </section>
  );
}

function ExerciseMinutes() {
  const a: Array<[number, number]> = [[0, 70], [16.7, 82], [33.3, 2], [50, 56], [66.7, 46], [83.3, 55], [100, 51]];
  const b: Array<[number, number]> = [[0, 53], [16.7, 63], [33.3, 74], [50, 66], [66.7, 75], [83.3, 70], [100, 60]];
  return (
    <Card title="Exercise Minutes" desc="Your exercise minutes are ahead of where you normally are.">
      <div style={{ position: "relative", height: 170 }}>
        {[0, 1, 2, 3, 4].map((i) => (
          <span key={i} style={{ position: "absolute", left: 0, right: 0, top: `${i * 25}%`, height: 1, background: v("color-neutral-100") }} />
        ))}
        <svg viewBox="-1 -4 102 108" preserveAspectRatio="none" style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }} aria-hidden>
          <Line pts={b} color="var(--color-destructive-400)" marker="dot" />
          <Line pts={a} color="var(--color-accent)" marker="dot" />
        </svg>
      </div>
      <div style={{ display: "flex", justifyContent: "space-between" }}>
        {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
          <span key={d} style={{ ...text("body-xs"), ...muted }}>
            {d}
          </span>
        ))}
      </div>
    </Card>
  );
}

function Payments() {
  const rows: Array<[string, string, string]> = [
    ["List the main security features to look for", "Approved", "domain investor"],
    ["Why is it important to use a trusted third party", "Rejected", "startup founder"],
    ["What documentation is usually required", "Needs attention", "domain broker"],
    ["Why is it important to use a trusted third party", "Open", "startup founder"],
    ["Why is it important to use a trusted third party", "Unassigned", "startup founder"],
  ];
  const col = (w?: number): CSSProperties => ({ width: w, flex: w ? undefined : 1, minWidth: 0, padding: `0 ${v("spacing-lg")}`, display: "flex", alignItems: "center" });
  return (
    <Card
      title="Payments"
      desc="Manage your payments."
      bleed={
        <div style={{ display: "flex", flexDirection: "column", marginTop: `calc(-1 * ${v("spacing-sm")})` }}>
          <div style={{ height: 40, display: "flex", alignItems: "center", background: v("color-neutral-100"), ...text("body-xs"), fontWeight: medium, color: v("color-neutral-500") }}>
            <span style={col()}>Prompt</span>
            <span style={col(184)}>Branding</span>
            <span style={col(152)}>Status</span>
            <span style={col(160)}>Personas</span>
          </div>
          {rows.map(([q, s, p], i) => (
            <div key={i} style={{ height: 44, display: "flex", alignItems: "center", borderBottom: `1px solid ${v("color-neutral-100")}` }}>
              <span style={{ ...col(), ...text("body-sm"), fontWeight: medium, color: v("color-foreground") }}>
                <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{q}</span>
              </span>
              <span style={{ ...col(184), ...text("body-sm"), fontWeight: medium, color: v("color-foreground"), gap: 6 }}>
                <SysIcon name="slash" style={ico(12, v("color-muted-foreground"))} /> Non-branded
              </span>
              <span style={col(152)}>
                <StatusBadge status={s} />
              </span>
              <span style={col(160)}>
                <PersonaCell persona={p} />
              </span>
            </div>
          ))}
        </div>
      }
    >
      {null}
    </Card>
  );
}

function ShareDocument() {
  const people: Array<[string, string, string, string]> = [
    ["O", "Olivia Martin", "m@example.com", "Can edit"],
    ["I", "Isabella Nguyen", "b@example.com", "Can view"],
    ["S", "Sofia Davis", "p@example.com", "Can view"],
    ["E", "Ethan Thompson", "e@example.com", "Can view"],
  ];
  return (
    <Card title="Share this document" desc="Anyone with the link can view this document.">
      <div style={{ display: "flex", gap: v("spacing-sm") }}>
        <Input value="http://example.com/link/to/document" style={{ flex: 1 }} />
        <Btn>
          <SysIcon name="copy" style={ico(14)} /> Copy link
        </Btn>
      </div>
      <span style={{ height: 1, background: v("color-border") }} />
      <div style={{ display: "flex", flexDirection: "column", gap: v("spacing-lg") }}>
        <span style={{ ...text("body-sm"), fontWeight: medium, color: v("color-foreground") }}>People with access</span>
        {people.map(([l, n, e, role]) => (
          <div key={n} style={{ display: "flex", alignItems: "center", gap: v("spacing-md") }}>
            <Avatar letter={l} />
            <span style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column" }}>
              <span style={{ ...text("body-sm"), ...oneLine, fontWeight: medium, color: v("color-foreground") }}>{n}</span>
              <span style={{ ...text("body-xs"), ...oneLine, ...muted }}>{e}</span>
            </span>
            <RoleSelect initial={role} />
          </div>
        ))}
      </div>
    </Card>
  );
}

function ReportIssue() {
  const select = (value: string) => <Input value={value} icon={undefined} style={{ justifyContent: "space-between" }} />;
  return (
    <Card title="Report an issue" desc="What area are you having problems with?">
      <div style={{ display: "flex", gap: v("spacing-md") }}>
        <Field label="Area">{select("Domain Name Services")}</Field>
        <Field label="Security Level">{select("Severity 2")}</Field>
      </div>
      <Field label="Subject">
        <Input placeholder="I need help with..." />
      </Field>
      <Field label="Description">
        <Input placeholder="Please include all information relevant to your issue." multiline />
      </Field>
      <div style={{ display: "flex", justifyContent: "space-between" }}>
        <Btn>Cancel</Btn>
        <Btn kind="primary">Submit</Btn>
      </div>
    </Card>
  );
}

/* ── Board ──────────────────────────────────────────────────────── */

export function Components() {
  const { band } = useFrame();
  // Two columns when wide; one column below that, like a responsive component gallery.
  return (
    <div style={{ display: "grid", gridTemplateColumns: band === "lg" ? "609fr 779fr" : "minmax(0, 1fr)", gap: v("spacing-md"), padding: v("spacing-md"), background: v("color-background"), alignItems: "start" }}>
      <div style={{ display: "flex", flexDirection: "column", gap: v("spacing-md") }}>
        <TotalRevenue />
        <UpgradeSubscription />
        <TeamMembers />
        <CookieSettings />
        <CreateAccount />
        <Chat />
        <RepoCard />
        <DateRange />
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: v("spacing-md") }}>
        <div style={{ display: "flex", flexWrap: "wrap", gap: v("spacing-md") }}>
          <MiniCalendar />
          <MoveGoal />
        </div>
        <ExerciseMinutes />
        <Payments />
        <ShareDocument />
        <ReportIssue />
      </div>
    </div>
  );
}
