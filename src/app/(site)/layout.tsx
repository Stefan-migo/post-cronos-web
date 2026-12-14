import type { Metadata } from "next";
import "./globals.css";
import { getContentProvider } from "@/content";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { absoluteUrl, siteOrigin } from "@/lib/navigation";

/**
 * Sol Pro is served by Adobe Fonts (Typekit), per the brand kit decision: one
 * family for the whole site. The kit publishes 400 and 700, roman and italic,
 * so every weight below resolves against that pair. The stacks in
 * `globals.css` keep system-ui as the fallback for a blocked CDN.
 */
const TYPEKIT_STYLESHEET = "https://use.typekit.net/yna4ofx.css";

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
    // Icons come from the App Router file conventions: `favicon.ico`,
    // `icon.svg` and `apple-icon.png`, all the brand's black monochrome pack.
  };
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-AR">
      <head>
        <link rel="preconnect" href="https://use.typekit.net" crossOrigin="anonymous" />
        <link rel="stylesheet" href={TYPEKIT_STYLESHEET} />
      </head>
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
