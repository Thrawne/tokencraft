import type { Metadata } from "next";
import Link from "next/link";
import { CONTACT, LegalPage, List, Section } from "@/components/landing/Legal";

export const metadata: Metadata = {
  title: "Terms of Service · TokenCraft",
  description: "The rules for using TokenCraft, in plain words.",
};

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms of Service"
      intro={
        <p>
          These terms are the agreement between you and me, the individual who runs TokenCraft (“I”, “me”). By using TokenCraft you agree to
          them. If you do not agree, please do not use it.
        </p>
      }
    >
      <Section title="What TokenCraft is">
        <p>
          TokenCraft is a web app for building design systems (colours, type, spacing, corners and more), previewing them, and exporting
          them to tools such as Claude, Figma, Tailwind, CSS and shadcn/ui. It is currently free to use.
        </p>
      </Section>

      <Section title="Your account">
        <List
          items={[
            "You can use TokenCraft without an account. Signing in is optional and lets your systems sync between computers.",
            "Keep access to your email, Google or GitHub account secure: whoever controls it can sign in to your TokenCraft account.",
            "You must be at least 13 years old, or the minimum age to use online services where you live, if that is higher.",
          ]}
        />
      </Section>

      <Section title="Your work is yours">
        <p>
          You own the design systems you create and everything you export from TokenCraft. You give me only the permission needed to store,
          sync and display them for you, and to serve share links you create. I do not claim any rights to your work and I do not use it
          for anything else.
        </p>
        <p>
          You are responsible for what you put into TokenCraft. Only import websites, logos, fonts and token files you have the right to
          use, and respect the licences of the fonts and icon sets you choose.
        </p>
      </Section>

      <Section title="Share links">
        <p>
          A share link lets anyone who has it view the system it points to. Only share links with people you trust, and turn off a live link
          when you no longer want it to work. Snapshot links contain the system itself, so they cannot be turned off once sent.
        </p>
      </Section>

      <Section title="Acceptable use">
        <p>Please do not:</p>
        <List
          items={[
            "break the law, or infringe anyone else’s rights, using TokenCraft;",
            "try to access other people’s accounts or data, or get around TokenCraft’s security;",
            "use the website import to attack, overload or scrape sites, or to reach private networks;",
            "overload the service, or use automated means to access it in a way that harms it or other people;",
            "upload anything harmful, such as malware.",
          ]}
        />
        <p>I may suspend or remove accounts or share links that break these rules.</p>
      </Section>

      <Section title="Other services">
        <p>
          TokenCraft works with services run by others, including Supabase, Vercel, Google, GitHub, Figma, Anthropic (Claude), Google
          Fonts and Iconify. Your use of those services is governed by their own terms. TokenCraft is not affiliated with or endorsed by
          them.
        </p>
      </Section>

      <Section title="Changes and availability">
        <p>
          TokenCraft is in active development. Features may change, be added or be removed, and the service may sometimes be unavailable. I
          may stop offering TokenCraft; if I do, I will give reasonable notice where I can so you can export your systems. Keep your own
          copies of important work: your systems can be exported at any time.
        </p>
      </Section>

      <Section title="No warranty">
        <p>
          TokenCraft is provided “as is” and “as available”, without warranties of any kind. Contrast checks and other suggestions are
          aids, not guarantees: check your work against the standards that apply to you before you ship it.
        </p>
      </Section>

      <Section title="Limitation of liability">
        <p>
          To the fullest extent the law allows, I am not liable for any indirect or consequential loss, or for loss of data, profits or
          business, arising from your use of TokenCraft. Nothing in these terms limits liability that cannot be limited by law.
        </p>
      </Section>

      <Section title="Ending your use">
        <p>
          You can stop using TokenCraft at any time and ask me to delete your account by writing to {CONTACT}. What happens to your data is
          described in the{" "}
          <Link href="/privacy" className="text-ink underline decoration-ink/30 underline-offset-2 hover:decoration-ink">
            Privacy Policy
          </Link>
          .
        </p>
      </Section>

      <Section title="Changes to these terms">
        <p>
          If these terms change, I will update the date at the top. For significant changes, I will say so in the app before they take
          effect. Continuing to use TokenCraft after that means you accept the new terms.
        </p>
      </Section>

      <Section title="Contact">
        <p>Questions about these terms: {CONTACT}.</p>
      </Section>
    </LegalPage>
  );
}
