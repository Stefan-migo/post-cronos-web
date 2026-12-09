interface SectionHeadingProps {
  index?: string;
  eyebrow: string;
  title: string;
  lede?: string;
  id?: string;
  className?: string;
  level?: 2 | 3;
}

export function SectionHeading({
  index,
  eyebrow,
  title,
  lede,
  id,
  className = "",
  level = 2,
}: SectionHeadingProps) {
  const Heading = level === 2 ? "h2" : "h3";

  return (
    <div className={`flex flex-col gap-5 ${className}`}>
      <div className="flex items-baseline gap-4">
        {index ? <span className="font-display text-sm text-ember/80">{index}</span> : null}
        <p className="eyebrow">{eyebrow}</p>
      </div>
      <Heading id={id} className="display-md max-w-[22ch] text-starlight">
        {title}
      </Heading>
      {lede ? <p className="prose-pc">{lede}</p> : null}
    </div>
  );
}
