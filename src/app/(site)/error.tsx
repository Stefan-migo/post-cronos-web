"use client";

import Link from "next/link";
import { useEffect } from "react";

/**
 * Recoverable error state.
 *
 * The site never replaces a failed content read with empty or stale-looking
 * content: it says the read failed and offers a retry, which is what
 * `docs/content-contract.md` asks for.
 */
export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[post-cronos] rendering error", error);
  }, [error]);

  return (
    <section className="bg-void pb-28 pt-32">
      <div className="container-pc max-w-2xl">
        <p className="eyebrow text-warning">Error recuperable</p>
        <h1 className="display-lg mt-6 text-starlight">No pudimos cargar esta página</h1>
        <p className="prose-pc mt-6">
          Puede ser un problema momentáneo al leer el contenido editorial. Nada se perdió: la página se
          vuelve a pedir tal como está publicada.
        </p>
        {error.digest ? (
          <p className="mt-4 text-xs text-muted/70">
            Referencia para soporte: <code className="text-starlight">{error.digest}</code>
          </p>
        ) : null}
        <div className="mt-10 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={reset}
            className="rounded-full bg-ember px-6 py-3 text-sm font-medium text-void transition-colors hover:bg-starlight"
          >
            Reintentar
          </button>
          <Link
            href="/"
            className="rounded-full border border-line px-6 py-3 text-sm font-medium text-starlight transition-colors hover:border-ember hover:text-ember"
          >
            Volver al inicio
          </Link>
        </div>
      </div>
    </section>
  );
}
