"use client";

import { useEffect, useRef, useState } from "react";
import type { ProcessPhotoDocument } from "@/content/types";

export function ProcessGallery({
  photos,
  title,
  subtitle,
}: {
  photos: ProcessPhotoDocument[];
  /** Editable section title (siteSettings.processTitle). */
  title: string;
  /** Optional editable subtitle (siteSettings.processSubtitle). */
  subtitle?: string;
}) {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reduced, setReduced] = useState(true);
  const root = useRef<HTMLElement>(null);
  const count = photos.length;

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (count < 2 || paused || reduced) return;
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible" && !root.current?.matches(":hover, :focus-within")) {
        setActive((index) => (index + 1) % count);
      }
    }, 6000);
    return () => window.clearInterval(timer);
  }, [count, paused, reduced]);

  const move = (delta: number) => setActive((index) => (index + delta + count) % count);
  const sectionHeading = (
    <div>
      <h2 id="process-title" className="display-md">{title}</h2>
      {subtitle ? <p className="mt-3 max-w-xl text-starlight">{subtitle}</p> : null}
    </div>
  );

  if (count === 0) return <section className="container-pc py-16" aria-labelledby="process-title">{sectionHeading}<p className="mt-4 max-w-xl text-starlight">La selección de fotografías todavía está siendo aprobada.</p></section>;

  if (count === 1) {
    const photo = photos[0]!;
    return <section className="container-pc py-16" aria-labelledby="process-title">{sectionHeading}<figure className="mt-8 max-w-4xl"><img src={photo.content.imageUrl} alt={photo.content.imageAlt} width={photo.content.imageWidth} height={photo.content.imageHeight} loading="lazy" decoding="async" className="max-h-[72vh] w-full object-contain object-left" /><figcaption className="mt-3 break-words text-sm text-starlight">{photo.content.caption ? <span>{photo.content.caption} </span> : null}<span>{photo.content.credit}</span></figcaption></figure></section>;
  }

  return <section ref={root} className="container-pc py-16" aria-labelledby="process-title" onKeyDown={(event) => { if (event.key === "ArrowLeft") { event.preventDefault(); move(-1); } if (event.key === "ArrowRight") { event.preventDefault(); move(1); } }}><div aria-roledescription="carousel" aria-label="Galería del proceso" tabIndex={0} className="focus-visible:outline-ember">{sectionHeading}<div className="mt-8 flex items-center justify-center gap-3 overflow-hidden py-5 sm:gap-6">{[-1, 0, 1].map((offset) => { const index = (active + offset + count) % count; const photo = photos[index]!; return <figure key={`${offset}-${photo.id}`} aria-label={`${index + 1} de ${count}`} aria-hidden={offset !== 0} className={`min-w-0 flex-[0_0_76%] transition-[transform,opacity] duration-500 sm:flex-[0_0_60%] md:flex-[0_0_48%] ${offset === 0 ? "scale-100 opacity-100" : "scale-90 opacity-45"}`}><img src={photo.content.imageUrl} alt={photo.content.imageAlt} width={photo.content.imageWidth} height={photo.content.imageHeight} loading="lazy" decoding="async" className="max-h-[65vh] w-full object-contain" /><figcaption className="mt-3 break-words text-sm text-starlight">{photo.content.caption ? <span>{photo.content.caption} </span> : null}<span>{photo.content.credit}</span></figcaption></figure>; })}</div><div className="flex flex-wrap items-center justify-center gap-3"><button type="button" aria-label="Fotografía anterior" onClick={() => move(-1)} className="rounded-full border border-line px-4 py-2 text-starlight hover:border-ember">Anterior</button><button type="button" aria-label="Fotografía siguiente" onClick={() => move(1)} className="rounded-full border border-line px-4 py-2 text-starlight hover:border-ember">Siguiente</button><button type="button" aria-pressed={paused} onClick={() => setPaused((value) => !value)} className="rounded-full border border-line px-4 py-2 text-starlight hover:border-ember">{paused ? "Reanudar" : "Pausar"}</button></div><p className="sr-only" aria-live="polite" aria-atomic="true">{active + 1} de {count}</p></div></section>;
}
