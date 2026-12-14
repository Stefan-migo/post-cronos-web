import type { ReactNode } from "react";

/**
 * Root layout for the embedded Sanity Studio. It intentionally loads no site
 * CSS, header or footer: the Studio owns the whole viewport at `/studio`.
 */
export default function StudioRootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="es-AR">
      <body>{children}</body>
    </html>
  );
}
