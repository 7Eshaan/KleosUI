import "@fontsource-variable/geist";
import "@fontsource-variable/geist-mono";
import "@fontsource/instrument-serif/400.css";
import "@fontsource/instrument-serif/400-italic.css";
import type { Metadata, Viewport } from "next";
import { MotionProvider } from "@/components/site/motion-provider";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";
import { THEME_INIT_SCRIPT } from "@/components/site/theme-config";
import { ThemeProvider } from "@/components/site/theme-provider";
import type { ComponentSlug } from "@/lib/catalog";
import { getAllServerComponents } from "@/lib/server-registry";
import "./globals.css";

const SITE_URL = "https://kleosui.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "KleosUI — Interfaces in motion",
    template: "%s — KleosUI",
  },
  description:
    "Free, open-source React components with finely tuned motion. Preview, copy, and make them yours.",
  applicationName: "KleosUI",
  authors: [{ name: "7Eshaan", url: "https://github.com/7Eshaan" }],
  creator: "7Eshaan",
  keywords: [
    "React components",
    "motion",
    "Tailwind CSS",
    "UI library",
    "open source",
    "shadcn registry",
    "KleosUI",
  ],
  alternates: {
    canonical: "/",
  },
  icons: {
    icon: [{ url: "/icon.svg", type: "image/svg+xml" }],
    shortcut: "/icon.svg",
  },
  openGraph: {
    type: "website",
    url: SITE_URL,
    siteName: "KleosUI",
    title: "KleosUI — Interfaces in motion",
    description:
      "Free, open-source React components with finely tuned motion. Preview, copy, and make them yours.",
    images: [
      {
        url: "/images/og.png",
        width: 1200,
        height: 630,
        alt: "KleosUI — Interfaces in motion, featuring a cobalt Pegasus engraving",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "KleosUI — Interfaces in motion",
    description:
      "Free, open-source React components with finely tuned motion. Preview, copy, and make them yours.",
    images: ["/images/og.png"],
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fbfaf7" },
    { media: "(prefers-color-scheme: dark)", color: "#101216" },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const components = getAllServerComponents();
  const descriptions: Partial<Record<ComponentSlug, string>> = {};
  for (const item of components) {
    descriptions[item.entry.slug] = item.meta.description;
  }

  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="relative bg-paper text-ink antialiased">
        {/* Tasteful ultra-subtle paper grain overlay */}
        <div
          aria-hidden="true"
          className="paper-grain pointer-events-none fixed inset-0 z-50 opacity-[0.028] dark:opacity-[0.042]"
        />

        <ThemeProvider>
          <MotionProvider>
            <div className="relative flex min-h-dvh flex-col">
              <SiteHeader descriptions={descriptions} />
              <main className="flex-1">{children}</main>
              <SiteFooter />
            </div>
          </MotionProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
