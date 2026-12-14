"use client";

import { useEffect, useState } from "react";
import type { ProcessPhotoDocument } from "@/content/types";
import FlexCarousel from "./flex-carousel";

/**
 * Process gallery of `/escuadrona`: the Flex carousel of React Bits (vendored
 * in `flex-carousel.tsx`), configured with the reference tunables of the
 * published demo: gap 30, lensWidth 0.96, lensHeight 1.24, bend 0.55 and
 * cardHeight 0.61 over the default `liquid` bend preset.
 *
 * The WebGL silhouette needs WebGL2. When the context is unavailable the
 * section falls back to a plain photo grid so the process pictures never
 * disappear; the band keeps its height while the capability is probed so the
 * page never shifts.
 */
const BAND_HEIGHT = "clamp(22rem, 46vw, 40rem)";

/** Reference parameters of the Flex carousel demo. */
const FLEX = {
  gap: 30,
  lensWidth: 0.96,
  lensHeight: 1.24,
  bend: 0.55,
  cardHeight: 0.61,
  /** Softly rounds the WebGL cards to match the site's card corners. */
  radius: 6,
} as const;

interface ProcessGalleryProps {
  photos: ProcessPhotoDocument[];
  /** Editable section title (siteSettings.processTitle). */
  title: string;
  /** Optional editable subtitle (siteSettings.processSubtitle). */
  subtitle?: string;
}

function supportsWebgl2(): boolean {
  try {
    return Boolean(document.createElement("canvas").getContext("webgl2"));
  } catch {
    return false;
  }
}

export function ProcessGallery({ photos, title, subtitle }: ProcessGalleryProps) {
  const count = photos.length;
  const [webgl, setWebgl] = useState<boolean | null>(null);

  useEffect(() => {
    if (count < 2) return;
    setWebgl(supportsWebgl2());
  }, [count]);

  const heading = (
    <div>
      <h2 id="process-title" className="display-md">{title}</h2>
      {subtitle ? <p className="mt-3 max-w-xl text-starlight">{subtitle}</p> : null}
    </div>
  );

  if (count === 0) {
    return (
      <section className="container-pc py-16" aria-labelledby="process-title">
        {heading}
        <p className="mt-4 max-w-xl text-starlight">
          La selección de fotografías todavía está siendo aprobada.
        </p>
      </section>
    );
  }

  if (count === 1) {
    const photo = photos[0]!;
    return (
      <section className="container-pc py-16" aria-labelledby="process-title">
        {heading}
        <figure className="mt-8 max-w-4xl">
          <img
            src={photo.content.imageUrl}
            alt={photo.content.imageAlt}
            width={photo.content.imageWidth}
            height={photo.content.imageHeight}
            loading="lazy"
            decoding="async"
            className="max-h-[72vh] w-full object-contain object-left"
          />
          <figcaption className="mt-3 break-words text-sm text-starlight">
            {photo.content.caption ? <span>{photo.content.caption} </span> : null}
            <span>{photo.content.credit}</span>
          </figcaption>
        </figure>
      </section>
    );
  }

  const items = photos.map((photo) => ({
    src: photo.content.imageUrl,
    alt: photo.content.imageAlt,
    title: photo.content.title,
    subtitle: photo.content.credit,
  }));

  return (
    <section className="py-16" aria-labelledby="process-title">
      <div className="container-pc">{heading}</div>

      <div className="mt-10 w-full text-starlight" style={{ height: BAND_HEIGHT }}>
        {webgl === true ? (
          <FlexCarousel
            items={items}
            ariaLabel="Galería del proceso"
            gap={FLEX.gap}
            lensWidth={FLEX.lensWidth}
            lensHeight={FLEX.lensHeight}
            bend={FLEX.bend}
            cardHeight={FLEX.cardHeight}
            radius={FLEX.radius}
          />
        ) : null}

        {webgl === false ? (
          <div className="container-pc h-full overflow-y-auto">
            <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {photos.map((photo) => (
                <li key={photo.id}>
                  <figure>
                    <img
                      src={photo.content.imageUrl}
                      alt={photo.content.imageAlt}
                      width={photo.content.imageWidth}
                      height={photo.content.imageHeight}
                      loading="lazy"
                      decoding="async"
                      className="aspect-[4/3] w-full object-cover"
                    />
                    <figcaption className="mt-2 break-words text-sm text-starlight">
                      <span className="eyebrow block">{photo.content.title}</span>
                      <span className="mt-1 block text-xs text-muted">{photo.content.credit}</span>
                    </figcaption>
                  </figure>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </div>
    </section>
  );
}
