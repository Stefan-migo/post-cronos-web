import Link from "next/link";
import { getContentProvider } from "@/content";
import { PostCronosLogotype } from "@/components/brand/post-cronos-logotype";
import { PostCronosSymbol } from "@/components/brand/post-cronos-symbol";
import { footerNavGroups } from "@/lib/navigation";

const linkClass =
  "text-sm text-starlight/80 transition-colors hover:text-ember focus-visible:text-ember";

/**
 * Footer content comes from the validated provider: the credit line, the
 * contact address and the site name are editorial, not hardcoded.
 *
 * Layout: the Post-Cronos lockup (isotipo + official logotype) and the credit
 * line on the left, grouped links on the right, the partner logos on their own
 * strip and the legal line at the bottom.
 */
export async function SiteFooter() {
  const settings = (await getContentProvider().getSiteSettings()).content;
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-line/60 bg-night">
      <div className="container-pc py-14 md:py-16">
        <div className="grid gap-12 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1.4fr)] lg:gap-20">
          <div>
            <Link
              href="/"
              aria-label="Post-Cronos — inicio"
              className="pc-logotype inline-flex items-center gap-3 text-starlight transition-colors hover:text-ember"
            >
              <PostCronosSymbol className="h-10 w-auto" strokeWidth={6} />
              <PostCronosLogotype className="h-5 w-auto" title="Post-Cronos" />
            </Link>
            {settings.footerCredit ? (
              <p className="mt-6 max-w-sm text-sm leading-relaxed text-muted">
                {settings.footerCredit}
              </p>
            ) : null}
          </div>

          <nav aria-label="Enlaces del pie" className="grid gap-10 sm:grid-cols-3">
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
              <ul className="mt-4 grid gap-2.5">
                <li>
                  <Link href="/#contacto" className={linkClass}>
                    Contacto
                  </Link>
                </li>
                <li>
                  <a href={`mailto:${settings.contactEmail}`} className={`break-all ${linkClass}`}>
                    {settings.contactEmail}
                  </a>
                </li>
                {settings.instagramUrl ? (
                  <li>
                    <a
                      href={settings.instagramUrl}
                      rel="noopener noreferrer me"
                      target="_blank"
                      className={linkClass}
                    >
                      Instagram
                    </a>
                  </li>
                ) : null}
              </ul>
            </div>
          </nav>
        </div>

        {/* Partner marks: the official white vectors, kept whole (no tint,
            no crop) so both signatures read exactly as delivered. Centred and
            wrapping, so more marks can join the row without a relayout. */}
        <div className="mt-14 flex flex-wrap items-center justify-center gap-x-12 gap-y-8 border-t border-line/60 pt-10">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/brand/hora-french.svg"
            alt="Hora French"
            loading="lazy"
            decoding="async"
            className="h-12 w-auto"
          />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/brand/cabustra.svg"
            alt="Cabustra Entertainment"
            loading="lazy"
            decoding="async"
            className="h-20 w-auto"
          />
        </div>

        <div className="mt-10 grid gap-4 border-t border-line/60 pt-6 text-center text-xs text-muted/80 sm:grid-cols-[1fr_auto_1fr] sm:items-center">
          <p className="sm:text-left">
            © {year} {settings.title}
          </p>
          <p className="flex items-center justify-center gap-2">
            <span>by</span>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/brand/handcode-horizontal-ivory.svg"
              alt="Hand Code"
              loading="lazy"
              decoding="async"
              className="h-7 w-auto"
            />
          </p>
          <p className="sm:justify-self-end sm:text-right">Un futuro posible para Córdoba.</p>
        </div>
      </div>
    </footer>
  );
}
