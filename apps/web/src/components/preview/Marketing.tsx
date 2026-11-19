"use client";

import { SysIcon } from "./SysIcon";
import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { useFrame, type Band } from "./ScaledFrame";
import { AreaChart, Avatar, Badge, Button, Card, Mark, Skel, fadeFoot, muted, text, v } from "./kit";

/*
 * Marketing web template — after Gumloop's homepage: a big left-aligned headline,
 * two actions, and a product shot of overlapping windows on a tinted plate.
 * Product shots follow stageshow: one hero window running off the plate's edge,
 * one satellite straddling it, real words only where the story is.
 */

/** Page gutter per canvas band: the template reflows like a real site. */
const gutter = (b: Band) => (b === "lg" ? 64 : b === "md" ? 40 : 20);
const usePage = (): CSSProperties => ({ paddingInline: gutter(useFrame().band) });
const W = (n: number) => ({ width: n, height: n, flexShrink: 0 }) as CSSProperties;

function Nav() {
  const page = usePage();
  const { band } = useFrame();
  return (
    <nav style={{ ...page, height: 72, display: "flex", alignItems: "center", gap: v("spacing-2xl") }}>
      <span style={{ ...text("body-md"), display: "flex", alignItems: "center", gap: v("spacing-sm"), fontWeight: 600, color: v("color-foreground") }}>
        <Mark size={22} />
        Orbit
      </span>
      <span style={{ display: band === "sm" ? "none" : "flex", gap: v("spacing-xl"), ...text("body-sm"), ...muted }}>
        <span>Product</span>
        <span>Customers</span>
        <span>Pricing</span>
        <span>Docs</span>
      </span>
      <span style={{ marginLeft: "auto", display: "flex", gap: v("spacing-sm") }}>
        {band !== "sm" && <Button variant="ghost">Sign in</Button>}
        <Button>Get started</Button>
      </span>
    </nav>
  );
}

/** The hero window: a simplified Orbit app, cropped by the plate. */
function HeroWindow() {
  const { band } = useFrame();
  return (
    <div
      style={{
        position: "absolute",
        left: band === "lg" ? 120 : band === "md" ? 64 : 20,
        top: 56,
        width: 1040,
        height: 600,
        background: v("color-background"),
        borderRadius: v("radius-lg"),
        border: `1px solid ${v("color-border")}`,
        boxShadow: v("shadow-lg"),
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
      }}
    >
      <div style={{ height: 40, display: "flex", alignItems: "center", gap: 6, padding: "0 14px", borderBottom: `1px solid ${v("color-border")}`, background: v("color-surface") }}>
        {[0, 1, 2].map((i) => (
          <span key={i} style={{ width: 10, height: 10, borderRadius: v("radius-full"), background: v("color-neutral-200") }} />
        ))}
      </div>
      <div style={{ flex: 1, display: "flex", minHeight: 0 }}>
        <div style={{ width: 196, flexShrink: 0, padding: v("spacing-lg"), borderRight: `1px solid ${v("color-border")}`, display: band === "sm" ? "none" : "flex", flexDirection: "column", gap: v("spacing-md") }}>
          <Skel w={88} h={10} tone="mid" />
          {[96, 72, 108, 64, 84].map((w, i) => (
            <span key={i} style={{ display: "flex", alignItems: "center", gap: v("spacing-sm") }}>
              <Skel w={14} h={14} style={{ borderRadius: v("radius-sm") }} />
              <Skel w={w} />
            </span>
          ))}
        </div>
        <div style={{ flex: 1, padding: v("spacing-xl"), display: "flex", flexDirection: "column", gap: v("spacing-lg") }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <span style={{ ...text("h5"), color: v("color-foreground") }}>Weekly report</span>
            <Skel w={72} h={24} style={{ borderRadius: v("button-radius") }} />
          </div>
          <Card>
            <span style={{ ...text("body-sm"), ...muted }}>Revenue</span>
            <span style={{ display: "flex", alignItems: "baseline", gap: v("spacing-sm") }}>
              <span style={{ ...text("h3"), color: v("color-foreground"), fontVariantNumeric: "tabular-nums" }}>$48.2k</span>
              <Badge state="success">+18%</Badge>
            </span>
            <AreaChart id="hero" points={[12, 14, 13, 17, 16, 20, 19, 24, 23, 27, 26, 31]} height={120} />
          </Card>
          <div style={{ display: "flex", gap: v("spacing-lg") }}>
            {[0, 1].map((i) => (
              <Card key={i} style={{ flex: 1 }}>
                <Skel w="40%" />
                <Skel w="70%" tone="mid" h={10} />
              </Card>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/** Satellite: a small card straddling the plate's lower-left edge. */
function Satellite() {
  const { band } = useFrame();
  if (band === "sm") return null;
  return (
    <div
      style={{
        position: "absolute",
        left: band === "lg" ? 40 : 20,
        top: 372,
        width: 300,
        background: v("color-background"),
        border: `1px solid ${v("color-border")}`,
        borderRadius: v("card-radius"),
        padding: v("card-padding"),
        boxShadow: v("shadow-xl"),
        display: "flex",
        flexDirection: "column",
        gap: v("spacing-md"),
      }}
    >
      <span style={{ display: "flex", alignItems: "center", gap: v("spacing-sm") }}>
        <span style={{ ...W(28), borderRadius: v("radius-full"), background: v("color-success-subtle"), display: "inline-flex", alignItems: "center", justifyContent: "center" }}>
          <SysIcon name="check" style={{ ...W(16), color: v("color-success-text") }} />
        </span>
        <span style={{ ...text("body-sm"), color: v("color-foreground"), fontWeight: v("font-weight-medium") as CSSProperties["fontWeight"] }}>Spring launch is on track</span>
      </span>
      <span style={{ display: "flex", flexDirection: "column", gap: v("spacing-sm") }}>
        <Skel w="92%" />
        <Skel w="64%" />
      </span>
      <span style={{ display: "flex", alignItems: "center", gap: 4 }}>
        {[200, 300, 100].map((s, i) => (
          <span key={s} style={{ marginLeft: i ? -8 : 0, borderRadius: v("radius-full"), boxShadow: `0 0 0 2px ${v("color-background")}` }}>
            <Avatar name={["A", "K", "M"][i]!} size={22} step={s} />
          </span>
        ))}
        <span style={{ ...text("body-xs"), ...muted, marginLeft: v("spacing-sm") }}>3 teammates</span>
      </span>
    </div>
  );
}

function Hero({ onDemo }: { onDemo: () => void }) {
  const page = usePage();
  const { band } = useFrame();
  return (
    <section style={{ ...page, paddingTop: band === "sm" ? 40 : 72, display: "flex", flexDirection: "column", gap: v("spacing-xl") }}>
      <span
        style={{
          ...text("body-xs"),
          alignSelf: "flex-start",
          display: "inline-flex",
          alignItems: "center",
          gap: v("spacing-sm"),
          padding: `${v("spacing-xs")} ${v("spacing-md")} ${v("spacing-xs")} ${v("spacing-xs")}`,
          borderRadius: v("radius-full"),
          border: `1px solid ${v("color-border")}`,
          color: v("color-muted-foreground"),
        }}
      >
        <span style={{ ...text("body-xs"), padding: `0 ${v("spacing-sm")}`, borderRadius: v("radius-full"), background: v("color-accent-subtle"), color: v("color-accent-text") }}>New</span>
        Orbit 2.0 is here
        <SysIcon name="arrow-right" style={W(12)} />
      </span>
      <h1 style={{ ...text("h1"), maxWidth: 760, color: v("color-foreground") }}>Plan, ship and measure in one calm workspace</h1>
      <p style={{ ...text("body-lg"), ...muted, maxWidth: 560 }}>
        Orbit brings your roadmap, launches and results together, so small teams spend less time updating tools and more time shipping.
      </p>
      <span style={{ display: "flex", gap: v("spacing-md") }}>
        <Button>
          Start free
          <SysIcon name="arrow-right" style={W(14)} />
        </Button>
        <Button variant="secondary" onClick={onDemo}>
          Book a demo
        </Button>
      </span>

      {/* Product shot on a tinted plate */}
      <div
        style={{
          position: "relative",
          marginTop: v("spacing-2xl"),
          height: band === "lg" ? 560 : band === "md" ? 460 : 320,
          borderRadius: v("radius-lg"),
          background: `linear-gradient(160deg, ${v("color-accent-50")}, ${v("color-neutral-100")})`,
          overflow: "hidden",
        }}
      >
        <HeroWindow />
        <Satellite />
      </div>
    </section>
  );
}

function Logos() {
  const page = usePage();
  const { band } = useFrame();
  const sm = band === "sm";
  return (
    <section style={{ ...page, paddingBlock: sm ? 40 : 56, display: "flex", flexDirection: sm ? "column" : "row", alignItems: sm ? "flex-start" : "center", gap: sm ? 20 : 48 }}>
      <span style={{ ...text("body-sm"), ...muted, flexShrink: 0 }}>Trusted by teams at</span>
      <span style={{ flex: 1, alignSelf: "stretch", display: "flex", flexWrap: "wrap", rowGap: 16, columnGap: 24, justifyContent: "space-between", alignItems: "center" }}>
        {[84, 64, 96, 72, 88, 68].slice(0, band === "lg" ? 6 : band === "md" ? 4 : 6).map((w, i) => (
          <span key={i} style={{ display: "flex", alignItems: "center", gap: 8, opacity: 0.9 }}>
            <Skel w={18} h={18} tone="mid" />
            <Skel w={w} h={10} tone="mid" />
          </span>
        ))}
      </span>
    </section>
  );
}

function Feature({ icon, title, body, children }: { icon: ReactNode; title: string; body: string; children: ReactNode }) {
  return (
    <Card style={{ flex: 1, gap: v("spacing-lg") }}>
      <div style={{ height: 200, borderRadius: v("card-inner-radius"), background: v("color-surface"), border: `1px solid ${v("color-border")}`, padding: v("spacing-lg"), display: "flex", flexDirection: "column", justifyContent: "center", gap: v("spacing-md"), overflow: "hidden" }}>
        {children}
      </div>
      <span style={{ ...W(32), borderRadius: v("radius-field"), background: v("color-accent-subtle"), color: v("color-accent-text"), display: "inline-flex", alignItems: "center", justifyContent: "center" }}>{icon}</span>
      <h3 style={{ ...text("h5"), color: v("color-foreground") }}>{title}</h3>
      <p style={{ ...text("body-sm"), ...muted }}>{body}</p>
    </Card>
  );
}

function Features() {
  const page = usePage();
  const { band } = useFrame();
  return (
    <section style={{ ...page, paddingBlock: band === "sm" ? 40 : 64, display: "flex", flexDirection: "column", gap: v("spacing-2xl") }}>
      <div style={{ display: "flex", flexDirection: "column", gap: v("spacing-md"), maxWidth: 620 }}>
        <span style={{ ...text("body-sm"), color: v("color-accent-text") }}>Why Orbit</span>
        <h2 style={{ ...text("h2"), color: v("color-foreground") }}>Everything a launch needs, nothing it doesn’t</h2>
      </div>
      <div style={{ display: "flex", flexDirection: band === "sm" ? "column" : "row", gap: band === "lg" ? v("spacing-xl") : v("spacing-lg") }}>
        <Feature icon={<SysIcon name="layers" style={W(16)} />} title="Plans that stay current" body="Roadmaps update themselves as work moves, so nobody chases status.">
          {(
            [
              ["success", "Shipped"],
              ["info", "In review"],
              ["warning", "At risk"],
            ] as const
          ).map(([s, label], i) => (
            <span key={s} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: v("spacing-sm"), borderRadius: v("radius-field"), background: v("color-background"), border: `1px solid ${v("color-border")}` }}>
              <Skel w={[96, 120, 80][i]!} />
              <Badge state={s}>{label}</Badge>
            </span>
          ))}
        </Feature>
        <Feature icon={<SysIcon name="zap" style={W(16)} />} title="Launch in a click" body="Turn a checklist into a launch with owners, dates and reminders.">
          <span style={{ ...text("body-xs"), ...muted }}>Launch name</span>
          <span style={{ ...text("body-sm"), color: v("color-foreground"), padding: `${v("input-padding-y")} ${v("input-padding-x")}`, border: `1px solid ${v("color-ring")}`, boxShadow: `0 0 0 3px ${v("color-accent-subtle")}`, borderRadius: v("input-radius"), background: v("color-background") }}>
            Spring launch
          </span>
          <Button style={{ alignSelf: "flex-start" }}>Create launch</Button>
        </Feature>
        <Feature icon={<SysIcon name="chart" style={W(16)} />} title="Results you can read" body="See what each launch moved, from signups to revenue, in one view.">
          <span style={{ display: "flex", alignItems: "flex-end", gap: v("spacing-sm"), height: 120 }}>
            {[40, 56, 48, 72, 64, 88, 100].map((h, i) => (
              <span key={i} style={{ flex: 1, height: `${h}%`, borderRadius: `${v("radius-sm")} ${v("radius-sm")} 0 0`, background: i === 6 ? v("color-accent") : v(`color-accent-${[100, 200, 100, 200, 300, 200, 500][i]}`) }} />
            ))}
          </span>
        </Feature>
      </div>
    </section>
  );
}

function Stats() {
  const page = usePage();
  const { band } = useFrame();
  return (
    <section style={{ ...page, paddingBlock: 48, display: "flex", flexDirection: band === "sm" ? "column" : "row", gap: v("spacing-xl") }}>
      {[
        ["12k+", "teams shipping with Orbit"],
        ["3.4×", "faster from plan to launch"],
        ["99.9%", "uptime, every month"],
      ].map(([n, label]) => (
        <div key={n} style={{ flex: 1, display: "flex", flexDirection: "column", gap: v("spacing-xs"), paddingTop: v("spacing-lg"), borderTop: `1px solid ${v("color-border")}` }}>
          <span style={{ ...text("h2"), color: v("color-foreground"), fontVariantNumeric: "tabular-nums" }}>{n}</span>
          <span style={{ ...text("body-sm"), ...muted }}>{label}</span>
        </div>
      ))}
    </section>
  );
}

function Cta() {
  const page = usePage();
  const { band } = useFrame();
  const sm = band === "sm";
  return (
    <section style={{ ...page, paddingBlock: 48 }}>
      <div style={{ borderRadius: v("radius-lg"), background: v("color-accent"), padding: sm ? 28 : band === "md" ? 40 : 56, display: "flex", flexDirection: sm ? "column" : "row", alignItems: sm ? "flex-start" : "center", justifyContent: "space-between", gap: v("spacing-2xl"), overflow: "hidden", position: "relative" }}>
        <div style={{ display: "flex", flexDirection: "column", gap: v("spacing-md"), maxWidth: 560 }}>
          <h2 style={{ ...text("h2"), color: v("color-accent-foreground") }}>Your next launch, calmer</h2>
          <p style={{ ...text("body-md"), color: v("color-accent-foreground"), opacity: 0.8 }}>Free for teams up to five. No card needed.</p>
        </div>
        <span style={{ display: "flex", gap: v("spacing-md"), flexShrink: 0 }}>
          <Button style={{ background: v("color-accent-foreground"), color: v("color-accent") }}>
            Start free
            <SysIcon name="arrow-right" style={W(14)} />
          </Button>
        </span>
      </div>
    </section>
  );
}

function Footer() {
  const page = usePage();
  const { band } = useFrame();
  return (
    <footer style={{ ...page, paddingBlock: 56, display: "flex", flexWrap: "wrap", gap: band === "lg" ? 64 : 40, ...fadeFoot(40) }}>
      <span style={{ display: "flex", flexDirection: "column", gap: v("spacing-md"), width: 240 }}>
        <span style={{ ...text("body-md"), display: "flex", alignItems: "center", gap: v("spacing-sm"), fontWeight: 600 }}>
          <Mark size={18} />
          Orbit
        </span>
        <Skel w={180} />
        <Skel w={140} />
      </span>
      {[0, 1, 2].map((c) => (
        <span key={c} style={{ display: "flex", flexDirection: "column", gap: v("spacing-md") }}>
          <Skel w={56} tone="mid" />
          {[72, 88, 64, 80].map((w, i) => (
            <Skel key={i} w={w} />
          ))}
        </span>
      ))}
    </footer>
  );
}

/** "Book a demo": a dialog that opens and closes with the system's modal transition. */
function DemoDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);
  const field: CSSProperties = {
    ...text("body-sm"),
    ...muted,
    padding: `${v("input-padding-y")} ${v("input-padding-x")}`,
    border: `1px solid ${v("input-border")}`,
    borderRadius: v("input-radius"),
  };
  return (
    <>
      <div className="tc-sys-scrim" data-open={open} onClick={onClose} style={{ position: "absolute", inset: 0, zIndex: 10, background: "color-mix(in srgb, var(--color-neutral-900) 40%, transparent)" }} />
      <div
        role="dialog"
        aria-label="Book a demo"
        className="tc-sys-modal"
        data-open={open}
        style={{
          position: "absolute",
          top: 96,
          left: "50%",
          marginLeft: -200,
          width: 400,
          maxWidth: "calc(100% - 32px)",
          zIndex: 11,
          display: "flex",
          flexDirection: "column",
          gap: v("spacing-lg"),
          padding: v("modal-padding"),
          borderRadius: v("modal-radius"),
          background: v("color-background"),
          boxShadow: v("modal-shadow"),
        }}
      >
        <span style={{ display: "flex", flexDirection: "column", gap: v("spacing-xs") }}>
          <h3 style={{ ...text("h4"), color: v("color-foreground") }}>Book a demo</h3>
          <p style={{ ...text("body-sm"), ...muted }}>A 20-minute walkthrough with someone from the team.</p>
        </span>
        <span style={field}>Work email</span>
        <span style={field}>Team size</span>
        <span style={{ display: "flex", justifyContent: "flex-end", gap: v("spacing-sm") }}>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={onClose}>Book a time</Button>
        </span>
      </div>
    </>
  );
}

export function Marketing() {
  const [demo, setDemo] = useState(false);
  return (
    <div style={{ background: v("color-background"), color: v("color-foreground"), position: "relative" }}>
      <DemoDialog open={demo} onClose={() => setDemo(false)} />
      <Nav />
      <Hero onDemo={() => setDemo(true)} />
      <Logos />
      <Features />
      <Stats />
      <Cta />
      <Footer />
    </div>
  );
}
