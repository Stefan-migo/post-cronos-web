import Link from "next/link";
import { PostCronosSymbol } from "@/components/brand/post-cronos-symbol";
import { PostCronosWordmark } from "@/components/brand/post-cronos-wordmark";
import { navigation } from "@/lib/navigation";

function NavLinks({ className }: { className?: string }) {
  return (
    <ul className={className}>
      {navigation.map((item) => (
        <li key={item.href}>
          <Link
            href={item.href}
            className="inline-block py-2 text-sm text-starlight/80 transition-colors hover:text-ember focus-visible:text-ember"
          >
            {item.label}
          </Link>
        </li>
      ))}
    </ul>
  );
}

/**
 * Sticky, translucent header. The mobile menu is a `<details>` element: it
 * opens with keyboard and pointer without shipping JavaScript, and it needs no
 * focus trap to be operable.
 */
export function SiteHeader() {
  return (
    <header className="sticky top-0 z-50 h-[var(--site-header-height)] border-b border-line/50 bg-void/75 backdrop-blur-md">
      <div className="container-pc flex h-full items-center justify-between gap-4">
        <Link
          href="/"
          className="group flex items-center gap-3 text-starlight transition-colors hover:text-ember"
          aria-label="Post-Cronos — inicio"
        >
          <PostCronosSymbol className="h-6 w-auto" strokeWidth={6} />
          <PostCronosWordmark className="hidden h-[0.95rem] w-auto sm:block" title="Post-Cronos" />
        </Link>

        <nav aria-label="Navegación principal" className="hidden md:block">
          <NavLinks className="flex items-center gap-8" />
        </nav>

        <details className="group relative md:hidden">
          <summary className="flex cursor-pointer list-none items-center gap-2 rounded-full border border-line px-3.5 py-2 text-[0.6875rem] uppercase tracking-meta text-starlight [&::-webkit-details-marker]:hidden">
            Menú
            <span
              aria-hidden="true"
              className="block h-1.5 w-3 border-y border-current transition-transform group-open:rotate-90"
            />
          </summary>
          <nav
            aria-label="Navegación principal"
            className="absolute right-0 top-[calc(100%+0.75rem)] w-56 rounded-2xl border border-line bg-night p-4 shadow-2xl"
          >
            <NavLinks className="flex flex-col gap-1" />
          </nav>
        </details>
      </div>
    </header>
  );
}
