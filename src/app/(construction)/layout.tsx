import type { Metadata } from "next";
import type { ReactNode } from "react";
import "@/app/(site)/globals.css";

/**
 * Root layout for the construction page. It is a separate root — like the
 * Studio — on purpose: the production domain must show the hero alone, with no
 * site header, no footer and no editorial content, so a slow or unavailable
 * CMS can never take down the only public page.
 */
const TYPEKIT_STYLESHEET = "https://use.typekit.net/yna4ofx.css";

export const metadata: Metadata = {
  title: "Página en construcción — Post-Cronos",
  description: "El sitio de Post-Cronos está en construcción.",
  robots: { index: false, follow: false },
};

export default function ConstructionRootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="es-AR">
      <head>
        <link rel="preconnect" href="https://use.typekit.net" crossOrigin="anonymous" />
        <link rel="stylesheet" href={TYPEKIT_STYLESHEET} />
      </head>
      <body className="min-h-[100svh] antialiased">{children}</body>
    </html>
  );
}
