interface InstagramLinkProps {
  url?: string | null;
  className?: string;
}

/**
 * Accessible external Instagram link with a decorative inline icon. Renders
 * nothing when the editorial URL is absent or blank, so no empty gap remains.
 */
export function InstagramLink({ url, className }: InstagramLinkProps) {
  const href = url?.trim();
  if (!href) return null;

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={`inline-flex items-center gap-2 ${className ?? ""}`.trim()}
    >
      <svg
        aria-hidden="true"
        focusable="false"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-4 w-4 shrink-0"
      >
        <rect x="3" y="3" width="18" height="18" rx="5" />
        <circle cx="12" cy="12" r="4" />
        <circle cx="17.5" cy="6.5" r="0.75" fill="currentColor" stroke="none" />
      </svg>
      <span>Instagram</span>
      <span className="sr-only"> (se abre en una pestaña nueva)</span>
    </a>
  );
}
