/**
 * Section heading for every page in the site.
 *
 * The section header is a system element, not a table of contents: no ordinal
 * number and no kicker label. Only the title, and the lede when the section
 * needs one. Anything numeric belongs to the content itself (rooms, editions,
 * credits), never to the heading.
 */
interface SectionHeadingProps {
  title: string;
  lede?: string;
  id?: string;
  className?: string;
  level?: 2 | 3;
  /** Opt-in smaller title size used by the newsletter blocks. */
  size?: "default" | "compact";
}

export function SectionHeading({
  title,
  lede,
  id,
  className = "",
  level = 2,
  size = "default",
}: SectionHeadingProps) {
  if (!title.trim()) return null;

  const Heading = level === 2 ? "h2" : "h3";
  const titleClass =
    size === "compact"
      ? "display-sm max-w-[22ch] text-starlight"
      : "display-md max-w-[22ch] text-starlight";

  return (
    <div className={`flex flex-col gap-5 ${className}`}>
      <Heading id={id} className={titleClass}>
        {title}
      </Heading>
      {lede && lede.trim() ? <p className="prose-pc">{lede}</p> : null}
    </div>
  );
}
