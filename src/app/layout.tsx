import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { getContentProvider } from "@/content";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { absoluteUrl, siteOrigin } from "@/lib/navigation";

/**
 * Self-hosted so a build never depends on a font CDN, and the first paint has
 * no third-party connection. Only the Latin subset is needed for Spanish.
 */
const display = localFont({
  src: "../fonts/anton-latin.woff2",
  variable: "--font-anton",
  weight: "400",
  display: "swap",
  preload: true,
  fallback: ["Anton", "Arial Narrow", "sans-serif"],
});

const sans = localFont({
  src: "../fonts/inter-latin.woff2",
  variable: "--font-inter",
  weight: "100 900",
  display: "swap",
  preload: true,
  fallback: ["system-ui", "-apple-system", "Segoe UI", "sans-serif"],
});

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getContentProvider().getSiteSettings();
  const origin = siteOrigin(settings.content.websiteUrl);

  return {
    metadataBase: new URL(origin),
    title: {
      default: settings.content.title,
      template: `%s — ${settings.content.title}`,
    },
    description: settings.content.teamSeoDescription,
    applicationName: settings.content.title,
    alternates: { canonical: "/" },
    openGraph: {
      type: "website",
      siteName: settings.content.title,
      locale: "es_AR",
      url: absoluteUrl("/", settings.content.websiteUrl),
      title: settings.content.title,
      description: settings.content.teamSeoDescription,
    },
    twitter: { card: "summary_large_image" },
    robots: { index: true, follow: true },
    icons: {
      icon: [{ url: "/brand/isotipo-blanco.png", type: "image/png", sizes: "180x213" }],
    },
  };
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-AR" className={`${display.variable} ${sans.variable}`}>
      <body className="min-h-[100svh] antialiased">
        <a
          href="#contenido"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-ember focus:px-5 focus:py-3 focus:text-sm focus:font-medium focus:text-void"
        >
          Saltar al contenido
        </a>
        <SiteHeader />
        <main id="contenido">{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
