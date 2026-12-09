import Link from "next/link";
import { getContentProvider } from "@/content";
import { footerLinks } from "@/lib/navigation";

/**
 * Footer content comes from the validated provider: the credit line, the
 * contact address and the site name are editorial, not hardcoded.
 */
export async function SiteFooter() {
  const settings = (await getContentProvider().getSiteSettings()).content;
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-line/60 bg-night">
      <div className="container-pc flex flex-col gap-10 py-14 md:py-16">
        <div className="flex flex-col gap-8 md:flex-row md:items-start md:justify-between">
          <div className="max-w-sm">
            <p className="font-display text-2xl uppercase tracking-wide text-starlight">
              {settings.title}
            </p>
            {settings.footerCredit ? (
              <p className="mt-3 text-sm leading-relaxed text-muted">{settings.footerCredit}</p>
            ) : null}
          </div>

          <nav aria-label="Enlaces del pie" className="grid grid-cols-2 gap-x-10 gap-y-2 sm:grid-cols-3">
            {footerLinks.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="text-sm text-muted transition-colors hover:text-starlight"
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="flex flex-col gap-2 text-sm">
            <span className="eyebrow">Contacto</span>
            <a
              href={`mailto:${settings.contactEmail}`}
              className="link-underline break-all text-starlight"
            >
              {settings.contactEmail}
            </a>
            {settings.instagramUrl ? (
              <a
                href={settings.instagramUrl}
                rel="noopener noreferrer me"
                target="_blank"
                className="link-underline text-muted"
              >
                Instagram
              </a>
            ) : null}
          </div>
        </div>

        <div className="flex flex-col gap-2 border-t border-line/60 pt-6 text-xs text-muted/80 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {year} {settings.title}
          </p>
          <p>Un futuro posible para Córdoba.</p>
        </div>
      </div>
    </footer>
  );
}
