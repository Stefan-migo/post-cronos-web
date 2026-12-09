import type { ArtistDocument } from "@/content/types";

export function ArtistFeature({ artist, role }: { artist: ArtistDocument; role?: string }) {
  const { name, bio, imageUrl, imageAlt, websiteUrl } = artist.content;
  return <section className="container-pc grid gap-10 py-20 md:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] md:items-center" aria-labelledby="artist-name">
    <div>{imageUrl ? <img src={imageUrl} alt={imageAlt ?? ""} loading="lazy" decoding="async" className="aspect-[4/5] w-full max-w-lg object-cover" /> : <div aria-hidden="true" className="flex aspect-[4/5] w-full max-w-lg items-end border border-line bg-night p-6"><span className="eyebrow">Retrato no disponible</span></div>}</div>
    <div>{role ? <p className="eyebrow mb-4">{role}</p> : null}<h2 id="artist-name" className="display-lg">{name}</h2><div className="prose-pc mt-8 break-words">{bio.split("\n\n").map((paragraph, index) => <p key={index}>{paragraph}</p>)}</div>{websiteUrl ? <a href={websiteUrl} target="_blank" rel="noreferrer" className="link-underline mt-7 inline-block text-starlight">Sitio web de {name}<span className="sr-only"> (se abre en una pestaña nueva)</span></a> : null}</div>
  </section>;
}
