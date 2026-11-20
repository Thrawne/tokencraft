import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Script from "next/script";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "TokenCraft",
  description: "Build a design system from atoms and see it live.",
};

/**
 * Links made before the landing page existed point at "/#/s/…", "/#/share/…" or carry a
 * sign-in "?code=". On "/" only, send them on to the app before anything paints.
 */
const LEGACY_REDIRECT = `(function(){var l=location;if(l.pathname==="/"&&(/^#\\//.test(l.hash)||/[?&](code|error)=/.test(l.search)))l.replace("/app"+l.search+l.hash)})()`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full`}>
      <body className="h-full">
        {children}
        <Script id="legacy-redirect" strategy="beforeInteractive">
          {LEGACY_REDIRECT}
        </Script>
      </body>
    </html>
  );
}
