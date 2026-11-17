"use client";

import type { CSSProperties, ReactNode } from "react";
import { Avatar, Badge, Button, Card, Mark, Skel, muted, text, v } from "./kit";
import { SysIcon } from "./SysIcon";
import { useFrame } from "./ScaledFrame";

/*
 * Blog post template: a long-read article where the type system does the work.
 * Real copy here (the article is the point), skeletons only in the chrome around it.
 * Every heading level, the body sizes, emphasis, links, a quote, a list and code appear once.
 */

const fg = { color: v("color-foreground") };
const medium = v("font-weight-medium") as CSSProperties["fontWeight"];

function Link({ children }: { children: ReactNode }) {
  return (
    <span style={{ color: v("link-color"), textDecorationLine: "underline", textDecorationStyle: v("link-underline") as CSSProperties["textDecorationStyle"], textUnderlineOffset: "0.2em" }}>
      {children}
    </span>
  );
}

function P({ children, style }: { children: ReactNode; style?: CSSProperties }) {
  return <p style={{ ...text("body-md"), ...fg, ...style }}>{children}</p>;
}

function Nav() {
  const { band } = useFrame();
  return (
    <nav style={{ height: 72, paddingInline: band === "lg" ? 64 : band === "md" ? 40 : 20, display: "flex", alignItems: "center", gap: v("spacing-2xl"), borderBottom: `1px solid ${v("color-border")}` }}>
      <span style={{ ...text("body-md"), ...fg, display: "flex", alignItems: "center", gap: v("spacing-sm"), fontWeight: 600 }}>
        <Mark size={22} />
        Orbit <span style={{ ...muted, fontWeight: 400 }}>Journal</span>
      </span>
      <span style={{ display: band === "sm" ? "none" : "flex", gap: v("spacing-xl"), ...text("body-sm"), ...muted }}>
        <span>Product</span>
        <span>Design</span>
        <span>Engineering</span>
      </span>
      <span style={{ marginLeft: "auto" }}>
        <Button variant="secondary">Subscribe</Button>
      </span>
    </nav>
  );
}

/** Cover art made from the accent ramp: abstract, never a stock photo. */
function Cover() {
  const { band } = useFrame();
  return (
    <div style={{ position: "relative", height: band === "sm" ? 220 : band === "md" ? 300 : 380, borderRadius: v("radius-lg"), overflow: "hidden", background: v("color-accent-100") }}>
      <span style={{ position: "absolute", left: "-6%", top: "18%", width: 420, height: 420, borderRadius: v("radius-full"), background: v("color-accent-200") }} />
      <span style={{ position: "absolute", left: "34%", top: "-30%", width: 360, height: 360, borderRadius: v("radius-full"), background: v("color-accent-300"), opacity: 0.8 }} />
      <span style={{ position: "absolute", right: "-8%", bottom: "-40%", width: 480, height: 480, borderRadius: v("radius-full"), background: v("color-accent") }} />
      <span style={{ position: "absolute", right: "18%", top: "26%", width: 120, height: 120, borderRadius: v("radius-full"), background: v("color-background") }} />
    </div>
  );
}

export function BlogPost() {
  const { band } = useFrame();
  const sm = band === "sm";
  const gutter = band === "lg" ? 64 : band === "md" ? 40 : 20;
  // A reading column that never runs wider than ~680px, and fills narrow canvases.
  const col: CSSProperties = { width: `min(680px, calc(100% - ${gutter * 2}px))`, marginInline: "auto" };
  return (
    <div style={{ background: v("color-background"), paddingBottom: v("spacing-4xl") }}>
      <Nav />

      <header style={{ ...col, paddingTop: v("spacing-4xl"), display: "flex", flexDirection: "column", gap: v("spacing-lg") }}>
        <span style={{ display: "flex", alignItems: "center", gap: v("spacing-sm") }}>
          <Badge state="neutral">Design</Badge>
          <span style={{ ...text("body-sm"), ...muted }}>8 min read</span>
        </span>
        <h1 style={{ ...text("h1"), ...fg }}>Why every project deserves its own design system</h1>
        <p style={{ ...text("body-lg"), ...muted }}>
          A small set of decisions, made once and named well, saves a hundred small arguments later. Here’s how we start each project.
        </p>
        <span style={{ display: "flex", alignItems: "center", gap: v("spacing-sm") }}>
          <Avatar name="Mara" size={36} step={300} />
          <span style={{ display: "flex", flexDirection: "column" }}>
            <span style={{ ...text("body-sm"), ...fg, fontWeight: medium }}>Mara Okafor</span>
            <span style={{ ...text("body-xs"), ...muted }}>Design lead · March 14</span>
          </span>
        </span>
      </header>

      <div style={{ width: `min(960px, calc(100% - ${gutter * 2}px))`, marginInline: "auto", marginTop: v("spacing-3xl") }}>
        <Cover />
      </div>

      <article style={{ ...col, marginTop: v("spacing-3xl"), display: "flex", flexDirection: "column", gap: v("spacing-lg") }}>
        <P>
          Most interfaces don’t fail because of one bad screen. They fail slowly, as <span style={text("body-md-bold")}>twelve shades of grey</span> and seven button sizes
          creep in. A design system is simply the list of things you’ve agreed not to decide again.
        </P>
        <P>
          It doesn’t need to be large. A spacing sequence, a type scale and a handful of colours cover most of it, and a <Link>shared token file</Link> keeps
          design and code saying the same thing.
        </P>

        <h2 style={{ ...text("h2"), ...fg, marginTop: v("spacing-xl") }}>Start with the atoms</h2>
        <P>
          Pick an accent, a neutral and the four state colours. Then choose a base unit, <span style={text("body-md-italic")}>four or eight</span>, and let every gap snap
          to it.
        </P>
        <ul style={{ ...text("body-md"), ...fg, margin: 0, paddingLeft: v("spacing-xl"), display: "flex", flexDirection: "column", gap: v("spacing-xs") }}>
          <li>One accent, generated into a 50–900 scale</li>
          <li>A spacing sequence with named roles, not raw numbers</li>
          <li>Three radii, with nested corners kept concentric</li>
        </ul>

        <blockquote style={{ margin: `${v("spacing-md")} 0`, paddingLeft: v("spacing-lg"), borderLeft: `3px solid ${v("color-accent")}` }}>
          <p style={{ ...text("h4"), ...fg }}>“The best systems are boring on purpose. Every surprise is a decision someone forgot to write down.”</p>
        </blockquote>

        <h3 style={{ ...text("h3"), ...fg, marginTop: v("spacing-md") }}>Name things by their job</h3>
        <P>
          A token called <code style={{ fontFamily: "ui-monospace, Menlo, monospace", fontSize: "0.9em", padding: "1px 6px", borderRadius: v("radius-sm"), background: v("color-neutral-100") }}>accent-500</code> tells
          you what it is. One called <code style={{ fontFamily: "ui-monospace, Menlo, monospace", fontSize: "0.9em", padding: "1px 6px", borderRadius: v("radius-sm"), background: v("color-neutral-100") }}>button-background</code> tells
          you where it goes, and that’s the one your components should use.
        </P>
        <pre
          style={{
            margin: 0,
            padding: v("spacing-lg"),
            borderRadius: v("radius-md"),
            background: v("color-neutral-900"),
            color: v("color-neutral-100"),
            fontFamily: "ui-monospace, Menlo, monospace",
            fontSize: 13,
            lineHeight: 1.7,
          }}
        >
          {`.button {\n  background: var(--button-background);\n  padding: var(--button-padding-y) var(--button-padding-x);\n  border-radius: var(--button-radius);\n}`}
        </pre>

        <h4 style={{ ...text("h4"), ...fg, marginTop: v("spacing-md") }}>Small print matters too</h4>
        <P>Captions, labels and helper text get their own steps, so the smallest words on the page are as deliberate as the largest.</P>
        <p style={{ ...text("body-sm"), ...muted }}>Body small · used for captions and secondary details.</p>
        <p style={{ ...text("body-xs"), ...muted }}>Body extra small · used for labels, metadata and legal lines.</p>

        <div
          style={{
            display: "flex",
            gap: v("spacing-md"),
            padding: v("card-padding"),
            borderRadius: v("card-radius"),
            background: v("color-info-subtle"),
            color: v("color-info-text"),
            marginTop: v("spacing-md"),
          }}
        >
          <SysIcon name="zap" size={20} />
          <span style={{ display: "flex", flexDirection: "column", gap: v("spacing-2xs") }}>
            <h5 style={{ ...text("h5"), color: "inherit" }}>Try it on your next project</h5>
            <span style={{ ...text("body-sm"), color: "inherit" }}>Start with three decisions and grow the system only when a real screen asks for it.</span>
          </span>
        </div>

        <h6 style={{ ...text("h6"), ...muted, marginTop: v("spacing-xl"), textTransform: "uppercase", letterSpacing: "0.06em" }}>Keep reading</h6>
        <div style={{ display: "grid", gridTemplateColumns: sm ? "1fr" : "1fr 1fr", gap: v("spacing-lg") }}>
          {["Choosing a type scale", "Colour ramps that hold contrast"].map((t, i) => (
            <Card key={t}>
              <div style={{ height: 96, borderRadius: v("card-inner-radius"), background: v(i ? "color-accent-200" : "color-accent-100") }} />
              <span style={{ ...text("h6"), ...fg }}>{t}</span>
              <Skel w="80%" />
            </Card>
          ))}
        </div>

        <Card style={{ marginTop: v("spacing-xl"), flexDirection: sm ? "column" : "row", alignItems: sm ? "stretch" : "center", justifyContent: "space-between", gap: v("spacing-lg") }}>
          <span style={{ display: "flex", flexDirection: "column", gap: v("spacing-2xs") }}>
            <span style={{ ...text("h5"), ...fg }}>Get the next essay</span>
            <span style={{ ...text("body-sm"), ...muted }}>One email a month. No spam.</span>
          </span>
          <span style={{ display: "flex", gap: v("spacing-sm") }}>
            <span
              style={{
                ...text("body-sm"),
                ...muted,
                width: sm ? undefined : 220,
                flex: sm ? 1 : undefined,
                padding: `${v("input-padding-y")} ${v("input-padding-x")}`,
                border: `1px solid ${v("input-border")}`,
                borderRadius: v("input-radius"),
              }}
            >
              you@studio.com
            </span>
            <Button>Subscribe</Button>
          </span>
        </Card>
      </article>
    </div>
  );
}
