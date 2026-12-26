import Link from "next/link";
import { getContentProvider } from "@/content";
import { PostCronosLogotype } from "@/components/brand/post-cronos-logotype";
import { PostCronosSymbol } from "@/components/brand/post-cronos-symbol";
import { InstagramLink } from "@/components/ui/instagram-link";
import {
  HANDCODE_URL,
  INSTITUTIONAL_PARTNERS,
  instagramHref,
  publishedSponsors,
} from "@/lib/footer";
import { footerNavGroups } from "@/lib/navigation";

const linkClass =
  "text-sm text-starlight/80 transition-colors hover:text-ember focus-visible:text-ember";

/**
 * Footer content comes from the validated provider: the credit line, the
 * contact address, sponsors and the site name are editorial, not hardcoded.
 *
 * Layout: brand, navigation and contact are centred as a balanced group; the
 * sponsor band renders only when a visible sponsor is published; the bottom
 * bar groups the copyright with the institutional partners on the left and the
 * Handcode credit on the right.
 */
export async function SiteFooter() {
  const settings = (await getContentProvider().getSiteSettings()).content;
  const year = new Date().getFullYear();
  const credit = settings.footerCredit.trim();
  const instagram = instagramHref(settings);
  const sponsors = publishedSponsors(settings);

  return (
    <footer className="border-t border-line/60 bg-night">
      <div className="container-pc py-14 md:py-16">
        <div className="mx-auto flex max-w-5xl flex-col items-center gap-10 text-center lg:flex-row lg:items-start lg:justify-center lg:gap-16 lg:text-left">
          <div className="flex max-w-xs flex-col items-center lg:items-start">
            <Link
              href="/"
              aria-label="Post-Cronos — inicio"
              className="pc-logotype inline-flex items-center gap-3 text-starlight transition-colors hover:text-ember"
            >
              <PostCronosSymbol className="h-10 w-auto" strokeWidth={6} />
              <PostCronosLogotype className="h-5 w-auto" title="Post-Cronos" />
            </Link>
            {credit ? (
              <p className="mt-5 max-w-sm text-sm leading-relaxed text-muted">{credit}</p>
            ) : null}
          </div>

          <nav
            aria-label="Enlaces del pie"
            className="grid w-full gap-8 sm:grid-cols-3 sm:gap-8 lg:w-auto lg:min-w-[38rem] lg:gap-8"
          >
            {footerNavGroups.map((group) => (
              <div key={group.title}>
                <p className="eyebrow">{group.title}</p>
                <ul className="mt-4 grid gap-2.5">
                  {group.links.map((item) => (
                    <li key={item.href}>
                      <Link href={item.href} className={linkClass}>
                        {item.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}

            <div>
              <p className="eyebrow">Contacto</p>
              <ul className="mt-4 grid justify-items-center gap-2.5 lg:justify-items-start">
                <li>
                  <Link href="/#contacto" className={linkClass}>
                    Contacto
                  </Link>
                </li>
                <li>
                  <a
                    href={`mailto:${settings.contactEmail}`}
                    className={`whitespace-nowrap ${linkClass}`}
                  >
                    {settings.contactEmail}
                  </a>
                </li>
                {instagram ? (
                  <li>
                    <InstagramLink url={instagram} className={linkClass} />
                  </li>
                ) : null}
              </ul>
            </div>
          </nav>
        </div>

        {/* Middle band: exclusively published sponsors. Without any visible
            sponsor the band, its border and its spacing are not rendered. */}
        {sponsors.length > 0 ? (
          <section
            aria-label="Sponsors"
            className="mt-14 border-t border-line/60 pt-10"
          >
            <ul className="flex flex-wrap items-center justify-center gap-x-12 gap-y-8">
              {sponsors.map((item, index) => {
                const mark = (
                  <span className="flex flex-col items-center gap-2">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.logoUrl}
                      alt={item.logoAlt || item.name}
                      loading="lazy"
                      decoding="async"
                      className="h-12 w-auto max-w-[10rem] object-contain md:h-14"
                    />
                    <span className="text-xs text-muted/80">{item.name}</span>
                  </span>
                );

                return (
                  <li
                    key={`${item.name}-${item.position}-${index}`}
                    className="flex items-center justify-center"
                  >
                    {item.url ? (
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`${item.name} (se abre en una pestaña nueva)`}
                        className="rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ember"
                      >
                        {mark}
                      </a>
                    ) : (
                      mark
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        ) : null}

        <div className="mt-10 flex flex-col items-center gap-5 border-t border-line/60 pt-6 text-xs text-muted/80 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-col items-center gap-2 text-center md:flex-row md:flex-wrap md:justify-start md:gap-x-5 md:gap-y-2 md:text-left">
            <p>
              © {year} {settings.title}
            </p>
            <ul
              aria-label="Colaboradores institucionales"
              className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2"
            >
              {INSTITUTIONAL_PARTNERS.map((partner) => {
                const mark = (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={partner.src}
                    alt={partner.name}
                    loading="lazy"
                    decoding="async"
                    className={`w-auto ${partner.height}`}
                  />
                );

                return (
                  <li key={partner.name} className="inline-flex items-center">
                    {partner.href ? (
                      <a
                        href={partner.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center rounded-sm transition-opacity hover:opacity-80 focus-visible:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ember"
                      >
                        {mark}
                        <span className="sr-only"> (se abre en una pestaña nueva)</span>
                      </a>
                    ) : (
                      mark
                    )}
                  </li>
                );
              })}
            </ul>
          </div>

          <a
            href={HANDCODE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ember"
          >
            <span>By</span>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/brand/handcode-horizontal-ivory.svg"
              alt="Handcode"
              loading="lazy"
              decoding="async"
              className="h-6 w-auto"
            />
            <span className="sr-only"> (se abre en una pestaña nueva)</span>
          </a>
        </div>
      </div>
    </footer>
  );
}
