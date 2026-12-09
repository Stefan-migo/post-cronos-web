/**
 * Renders the editorial gap in plain sight instead of hiding it.
 *
 * The message is not written here: it comes from `src/content/seeds/provenance.ts`
 * so the same inventory drives the page and `npm run check:launch`.
 */
export function PendingNote({
  message,
  label = "Pendiente de aprobación",
  className = "",
}: {
  message?: string;
  label?: string;
  className?: string;
}) {
  if (!message) return null;

  return (
    <aside
      className={`rounded-2xl border border-dashed border-line bg-dust/40 px-5 py-4 ${className}`}
    >
      <p className="eyebrow text-warning">{label}</p>
      <p className="mt-2 text-sm leading-relaxed text-muted">{message}</p>
    </aside>
  );
}
