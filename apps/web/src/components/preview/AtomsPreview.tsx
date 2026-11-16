"use client";

import { generateSpacing, RAMP_STEPS, STATE_NAMES, type TextStyleName } from "@tokencraft/core";
import type { CSSProperties, ReactNode } from "react";
import { useBuilder } from "@/lib/store";

/* Everything here is styled ONLY with the user's system variables (--color-*, --text-*, --radius-* …). */

const v = (name: string) => `var(--${name})`;

export function text(name: TextStyleName | "body-md-bold" | "body-md-italic"): CSSProperties {
  const p = `text-${name}`;
  return {
    fontFamily: v(`${p}-font-family`),
    fontSize: v(`${p}-font-size`),
    fontWeight: v(`${p}-font-weight`) as CSSProperties["fontWeight"],
    lineHeight: v(`${p}-line-height`),
    letterSpacing: v(`${p}-letter-spacing`),
    fontStyle: v(`${p}-font-style`) as CSSProperties["fontStyle"],
  };
}

function Section({ title, note, children }: { title: string; note: string; children: ReactNode }) {
  return (
    <section style={{ display: "flex", flexDirection: "column", gap: v("spacing-lg"), paddingBlock: v("spacing-2xl"), borderTop: `1px solid ${v("color-border")}` }}>
      <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: v("spacing-lg") }}>
        <h2 style={{ ...text("h4"), margin: 0, color: v("color-foreground") }}>{title}</h2>
        <span style={{ ...text("body-sm"), color: v("color-muted-foreground") }}>{note}</span>
      </div>
      {children}
    </section>
  );
}

function Ramp({ name }: { name: string }) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "80px repeat(10, 1fr)", alignItems: "center", gap: 4 }}>
      <span style={{ ...text("body-sm"), color: v("color-muted-foreground"), textTransform: "capitalize" }}>{name}</span>
      {RAMP_STEPS.map((step) => (
        <div key={step} style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          <div style={{ height: 40, borderRadius: v("radius-sm"), background: v(`color-${name}-${step}`), boxShadow: "inset 0 0 0 1px rgb(0 0 0 / 0.06)" }} />
          <span style={{ ...text("body-xs"), color: v("color-muted-foreground") }}>{step}</span>
        </div>
      ))}
    </div>
  );
}

export function AtomsPreview() {
  const config = useBuilder((s) => s.config);
  const scale = generateSpacing(config.spacing);
  const t = config.typography;
  const styles: TextStyleName[] = [
    ...(t.headings ? (["h1", "h2", "h3", "h4", "h5", "h6"] as const) : []),
    ...(t.body ? (["body-lg", "body-md", "body-sm", "body-xs"] as const) : []),
  ];
  const linkUnderline = t.link.underline;

  return (
    <div style={{ display: "flex", flexDirection: "column", color: v("color-foreground") }}>
      <header style={{ display: "flex", flexDirection: "column", gap: v("spacing-sm"), paddingBottom: v("spacing-2xl") }}>
        <span style={{ ...text("body-sm"), color: v("color-accent-text") }}>Atoms</span>
        <h1 style={{ ...(t.headings ? text("h2") : text("body-lg")), margin: 0 }}>The building blocks of your system</h1>
        <p style={{ ...text("body-md"), margin: 0, maxWidth: 560, color: v("color-muted-foreground") }}>
          Every value below comes from your atoms. Change one on the left and everything that uses it updates here.
        </p>
      </header>

      <Section title="Colour" note="Accent, neutrals and states">
        <div style={{ display: "flex", flexDirection: "column", gap: v("spacing-md") }}>
          <Ramp name="accent" />
          <Ramp name="neutral" />
          {STATE_NAMES.map((s) => (
            <Ramp key={s} name={s} />
          ))}
        </div>
      </Section>

      <Section title="Typography" note={`${t.headingFamily} / ${t.bodyFamily}`}>
        <div style={{ display: "flex", flexDirection: "column" }}>
          {styles.map((name) => (
            <div key={name} style={{ display: "grid", gridTemplateColumns: "96px 1fr", alignItems: "baseline", gap: v("spacing-lg"), paddingBlock: v("spacing-sm") }}>
              <span style={{ ...text("body-xs"), color: v("color-muted-foreground") }}>{name}</span>
              <span style={{ ...text(name), overflow: "hidden", whiteSpace: "nowrap", textOverflow: "ellipsis" }}>
                {name.startsWith("h") ? "Design once, use everywhere" : "Tokens keep every screen consistent, from the first sketch to the shipped product."}
              </span>
            </div>
          ))}
        </div>
        {t.body && (
          <p style={{ ...text("body-md"), margin: 0, maxWidth: 640 }}>
            Body copy can carry{" "}
            {t.emphasis && (
              <>
                <strong style={text("body-md-bold")}>bold emphasis</strong>, <em style={text("body-md-italic")}>an italic aside</em>,{" "}
              </>
            )}
            and{" "}
            <a
              href="#"
              onClick={(e) => e.preventDefault()}
              style={{
                color: t.link.enabled ? v("link-color") : "inherit",
                textDecorationLine: "underline",
                textDecorationStyle: linkUnderline,
                textUnderlineOffset: 3,
              }}
            >
              a link to somewhere useful
            </a>
            .
          </p>
        )}
      </Section>

      <Section title="Spacing" note={`${config.spacing.base}pt sequence · ${scale.length} steps`}>
        <div style={{ display: "flex", alignItems: "flex-end", gap: v("spacing-sm"), flexWrap: "wrap" }}>
          {scale.map((s) => (
            <div key={s} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
              <div style={{ width: v(`spacing-${String(s).replace(".", "_")}`), height: v(`spacing-${String(s).replace(".", "_")}`), background: v("color-accent-subtle"), boxShadow: `inset 0 0 0 1px ${v("color-accent")}` }} />
              <span style={{ ...text("body-xs"), color: v("color-muted-foreground") }}>{s}</span>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Radius" note="Small, medium (main) and large">
        <div style={{ display: "flex", gap: v("spacing-lg") }}>
          {(["sm", "md", "lg", "full"] as const).map((r) => (
            <div key={r} style={{ display: "flex", flexDirection: "column", gap: v("spacing-sm"), alignItems: "center" }}>
              <div style={{ width: 96, height: 72, borderRadius: v(`radius-${r}`), background: v("color-surface"), border: `1px solid ${v("color-border")}` }} />
              <span style={{ ...text("body-xs"), color: v("color-muted-foreground") }}>{r}</span>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Connected" note="Built from the atoms above — fuller molecules arrive next batch">
        <div style={{ display: "flex", alignItems: "center", gap: v("spacing-md") }}>
          <button
            style={{
              ...text("body-sm"),
              fontWeight: v("font-weight-medium") as CSSProperties["fontWeight"],
              background: v("button-background"),
              color: v("button-foreground"),
              borderRadius: v("button-radius"),
              padding: `${v("button-padding-y")} ${v("button-padding-x")}`,
              border: 0,
            }}
          >
            Primary action
          </button>
          <input
            placeholder="you@studio.com"
            style={{
              ...text("body-sm"),
              borderRadius: v("input-radius"),
              padding: `${v("input-padding-y")} ${v("input-padding-x")}`,
              border: `1px solid ${v("input-border")}`,
              background: v("color-background"),
              color: v("color-foreground"),
              minWidth: 240,
            }}
          />
          {STATE_NAMES.map((s) => (
            <span key={s} style={{ ...text("body-xs"), background: v(`color-${s}-subtle`), color: v(`color-${s}-text`), borderRadius: v("radius-badge"), padding: `2px ${v("spacing-sm")}`, textTransform: "capitalize" }}>
              {s}
            </span>
          ))}
        </div>
      </Section>
    </div>
  );
}
