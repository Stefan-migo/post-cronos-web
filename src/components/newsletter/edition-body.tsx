import type { NewsletterBlock } from "@/content/types";

type GalleryBlock = Extract<NewsletterBlock, { kind: "gallery" }>;

function galleryCaptionLine(block: GalleryBlock): string {
  const captions = block.images
    .map((image) => image.caption?.trim())
    .filter((caption): caption is string => Boolean(caption));
  const credits = Array.from(
    new Set(
      block.images
        .map((image) => image.credit?.trim())
        .filter((credit): credit is string => Boolean(credit)),
    ),
  );
  return [...captions, ...credits].join(" · ");
}

/**
 * Web renderer for the same block union the email renderer uses
 * (`src/lib/newsletter/render.ts`). One editorial source, two surfaces.
 * No HTML reaches this component: blocks are typed and validated upstream.
 */
export function EditionBody({ blocks }: { blocks: readonly NewsletterBlock[] }) {
  return (
    <div className="grid gap-6">
      {blocks.map((block, index) => {
        switch (block.kind) {
          case "heading":
            return (
              <h2
                key={index}
                className="display-md mt-4 max-w-[26ch] text-starlight first:mt-0"
              >
                {block.text}
              </h2>
            );
          case "quote":
            return (
              <blockquote
                key={index}
                className="border-l-2 border-ember/60 pl-5 font-display text-xl leading-snug uppercase text-starlight/90"
              >
                {block.text}
              </blockquote>
            );
          case "list":
            return (
              <ul key={index} className="grid gap-2 pl-5 text-muted">
                {block.items.map((item) => (
                  <li key={item} className="list-disc leading-relaxed marker:text-ember/60">
                    {item}
                  </li>
                ))}
              </ul>
            );
          case "image":
            return (
              <figure key={index} className="max-w-prose">
                <img
                  src={block.src}
                  alt={block.alt}
                  width={block.width}
                  height={block.height}
                  loading="lazy"
                  decoding="async"
                  className="h-auto w-full rounded-lg"
                />
                {block.caption || block.credit ? (
                  <figcaption className="mt-2 text-sm leading-relaxed text-muted">
                    {block.caption ? <>{block.caption} </> : null}
                    {block.credit ? <span>{block.credit}</span> : null}
                  </figcaption>
                ) : null}
              </figure>
            );
          case "gallery": {
            const captionLine = galleryCaptionLine(block);
            return (
              <figure key={index}>
                <div
                  className={`grid gap-2 ${block.columns === 2 ? "grid-cols-2" : "grid-cols-3"}`}
                >
                  {block.images.map((image, imageIndex) => (
                    <img
                      key={`${image.src}-${imageIndex}`}
                      src={image.src}
                      alt={image.alt}
                      width={image.width}
                      height={image.height}
                      loading="lazy"
                      decoding="async"
                      className="aspect-[4/3] w-full rounded-md object-cover"
                    />
                  ))}
                </div>
                {captionLine ? (
                  <figcaption className="mt-2 text-sm leading-relaxed text-muted">
                    {captionLine}
                  </figcaption>
                ) : null}
              </figure>
            );
          }
          case "paragraph":
          default:
            return (
              <p key={index} className="max-w-prose text-[1.0625rem] leading-[1.75] text-muted">
                {block.text}
              </p>
            );
        }
      })}
    </div>
  );
}
