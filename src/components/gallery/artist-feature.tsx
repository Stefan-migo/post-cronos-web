import type { ArtistDocument } from "@/content/types";

export function ArtistFeature({ artist, role }: { artist: ArtistDocument; role?: string }) {
  const { name, bio, imageUrl, imageAlt, websiteUrl } = artist.content;
  const hasImage = Boolean(imageUrl);
  const paragraphs = bio.split("\n\n").filter((paragraph) => paragraph.trim().length > 0);
  return (
    <section
      className={`container-pc grid gap-10 py-20 md:items-center${hasImage ? " md:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]" : ""}`}
      aria-labelledby="artist-name"
    >
      {imageUrl ? (
        <div>
          <img
            src={imageUrl}
            alt={imageAlt ?? ""}
            loading="lazy"
            decoding="async"
            className="aspect-[4/5] w-full max-w-lg object-cover"
          />
        </div>
      ) : null}
      <div>
        {role ? <p className="eyebrow mb-4">{role}</p> : null}
        <h2 id="artist-name" className="display-lg">{name}</h2>
        {paragraphs.length > 0 ? (
          <div className="prose-pc mt-8 break-words">
            {paragraphs.map((paragraph, index) => (
              <p key={index}>{paragraph}</p>
            ))}
          </div>
        ) : null}
        {websiteUrl ? <a href={websiteUrl} target="_blank" rel="noreferrer" className="link-underline mt-7 inline-block text-starlight">Sitio web de {name}<span className="sr-only"> (se abre en una pestaña nueva)</span></a> : null}
      </div>
    </section>
  );
}
