import type { Metadata } from "next";
import { CONTACT, LegalPage, List, Section } from "@/components/landing/Legal";

export const metadata: Metadata = {
  title: "Privacy Policy · TokenCraft",
  description: "What TokenCraft collects, why, where it is kept and how to have it deleted.",
};

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy Policy"
      intro={
        <p>
          TokenCraft is a tool for building design systems. It is run by an individual (“I”, “me”). This page explains, in plain words,
          what information TokenCraft handles, why, where it goes and what you can do about it. If anything here is unclear, write to{" "}
          {CONTACT}.
        </p>
      }
    >
      <Section title="The short version">
        <List
          items={[
            "You can use TokenCraft without an account. Your systems are then saved only in your own browser.",
            "If you sign in, I keep your email address and your design systems so they sync between your computers.",
            "Nobody else can see your systems unless you make a share link.",
            "I use privacy-respecting analytics to see how the site is used. I never sell your data or use it for advertising.",
          ]}
        />
      </Section>

      <Section title="What is saved in your browser">
        <p>
          Your design systems, settings and any fonts you upload are saved in your browser’s own storage (IndexedDB and local storage) on
          your device. They do not leave your device unless you sign in, make a share link, or export them. Clearing your browser’s site
          data deletes them.
        </p>
        <p>
          If you connect a folder for the Claude connector, TokenCraft writes copies of your systems into that folder on your computer. That
          folder is yours; TokenCraft does not upload it anywhere.
        </p>
      </Section>

      <Section title="What I collect when you sign in">
        <List
          items={[
            <>
              <strong className="font-medium text-ink">Account details:</strong> your email address, and, if you sign in with Google or GitHub,
              the basic profile they share (your name and profile picture). I do not receive your Google or GitHub password.
            </>,
            <>
              <strong className="font-medium text-ink">Your design systems:</strong> the systems you create, their settings and when they were
              last changed, so they can sync. When you delete a system, its contents are removed from your account; a small record that it
              was deleted (its id and the time) is kept so your other computers remove it too.
            </>,
            <>
              <strong className="font-medium text-ink">Share links:</strong> if you make a live link, a record of the link and the system it points
              to. Anyone with the link can see that system’s name and tokens until you turn the link off.
            </>,
          ]}
        />
        <p>
          Snapshot links (those containing “#/view/”) work differently: the system is packed into the link itself and is not stored on any
          server. Anyone you send that link to can read it.
        </p>
      </Section>

      <Section title="Usage analytics">
        <p>
          TokenCraft uses Ferno (useferno.com) to understand how the site is used: which pages are visited, clicks, scrolling, errors and
          rough device information. Before anything is sent, TokenCraft removes sign-in codes and the contents of share links from every
          event. Analytics are not linked to your name or email address. If you use an ad or tracker blocker, analytics simply do not load
          and TokenCraft works the same.
        </p>
      </Section>

      <Section title="When you import a website">
        <p>
          If you use “From a website”, TokenCraft’s server fetches the address you enter (and its stylesheets) to read its colours and
          fonts. Only that public page is fetched; the result is shown to you and is not kept on the server.
        </p>
      </Section>

      <Section title="Services TokenCraft relies on">
        <p>These companies process data on my behalf, only to run the service:</p>
        <List
          items={[
            <>
              <strong className="font-medium text-ink">Supabase</strong>: accounts, sign-in emails and storage of synced systems.
            </>,
            <>
              <strong className="font-medium text-ink">Vercel</strong>: hosting. Like any web host, it handles your IP address and basic
              request logs.
            </>,
            <>
              <strong className="font-medium text-ink">Ferno</strong>: usage analytics, as described above.
            </>,
            <>
              <strong className="font-medium text-ink">Google and GitHub</strong>: only if you choose to sign in with them.
            </>,
            <>
              <strong className="font-medium text-ink">Google Fonts and Iconify</strong>: fonts and icons are loaded from their servers, which
              see your IP address when your browser requests them.
            </>,
          ]}
        />
        <p>Some of these providers may store data outside your country, including in the United States.</p>
      </Section>

      <Section title="Cookies">
        <p>
          TokenCraft uses your browser’s storage to keep you signed in and to remember preferences such as dark mode. It does not use
          advertising cookies.
        </p>
      </Section>

      <Section title="How long data is kept">
        <p>
          Your account and synced systems are kept until you delete them or ask me to delete your account. Analytics and hosting logs are
          kept by the providers for their usual periods.
        </p>
      </Section>

      <Section title="Your choices and rights">
        <List
          items={[
            "Use TokenCraft without an account, so nothing leaves your browser.",
            "Delete any system at any time; it is removed from your account on the next sync.",
            "Turn off a live link at any time; it stops working for everyone.",
            <>
              Ask me for a copy of your data, to correct it, or to delete your account and everything in it, by writing to {CONTACT}. I will
              reply within 30 days.
            </>,
          ]}
        />
        <p>Depending on where you live, you may also have the right to complain to your data protection authority.</p>
      </Section>

      <Section title="Children">
        <p>TokenCraft is not meant for children under 13, and I do not knowingly collect their data.</p>
      </Section>

      <Section title="Changes">
        <p>
          If this policy changes, I will update the date at the top. For significant changes, I will say so in the app before they take
          effect.
        </p>
      </Section>

      <Section title="Contact">
        <p>Questions or requests about your data: {CONTACT}.</p>
      </Section>
    </LegalPage>
  );
}
