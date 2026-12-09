import Link from "next/link";

export default function NotFound() {
  return (
    <section className="bg-void pb-28 pt-32">
      <div className="container-pc max-w-2xl">
        <p className="eyebrow">404</p>
        <h1 className="display-lg mt-6 text-starlight">Esta página no existe todavía</h1>
        <p className="prose-pc mt-6">
          Puede que el enlace esté mal escrito o que el contenido ya no esté publicado. Las ediciones del
          newsletter, por ejemplo, solo existen como URL cuando ya se enviaron y se liberaron.
        </p>
        <div className="mt-10 flex flex-wrap gap-3">
          <Link
            href="/"
            className="rounded-full bg-ember px-6 py-3 text-sm font-medium text-void transition-colors hover:bg-starlight"
          >
            Ir al inicio
          </Link>
          <Link
            href="/newsletter"
            className="rounded-full border border-line px-6 py-3 text-sm font-medium text-starlight transition-colors hover:border-ember hover:text-ember"
          >
            Ver el archivo del newsletter
          </Link>
        </div>
      </div>
    </section>
  );
}
