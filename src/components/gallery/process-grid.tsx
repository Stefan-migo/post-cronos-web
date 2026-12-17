"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { ProcessPhotoDocument } from "@/content/types";

/**
 * Professional process image grid for room pages (S5): responsive columns,
 * hover/focus reveal of the title, caption and credit, and a single native
 * `<dialog>` lightbox with keyboard Escape, backdrop close, wrap-around
 * previous/next navigation and a body scroll lock while it is open.
 */
interface ProcessGridProps {
  photos: ProcessPhotoDocument[];
  title: string;
  subtitle?: string;
  emptyMessage: string;
}

export function ProcessGrid({ photos, title, subtitle, emptyMessage }: ProcessGridProps) {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const headingId = useId();
  const count = photos.length;
  const selectedPhoto =
    selectedIndex === null ? undefined : photos[selectedIndex];

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (selectedIndex === null) {
      if (dialog.open) dialog.close();
      return;
    }

    if (!dialog.open) {
      if (typeof dialog.showModal === "function") {
        dialog.showModal();
      } else {
        dialog.setAttribute("open", "");
        dialog.scrollIntoView?.({ block: "center" });
      }
    }
  }, [selectedIndex]);

  useEffect(() => {
    if (selectedIndex === null) return;
    const dialog = dialogRef.current;
    // Only the modal dialog locks body scroll; the non-modal fallback is inline.
    if (!dialog || typeof dialog.showModal !== "function") return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [selectedIndex]);

  const heading = (
    <div>
      <h2 id={headingId} className="display-md">
        {title}
      </h2>
      {subtitle ? <p className="mt-3 max-w-xl text-starlight">{subtitle}</p> : null}
    </div>
  );

  if (count === 0) {
    return (
      <section className="container-pc py-16" aria-labelledby={headingId}>
        {heading}
        <p className="mt-4 max-w-xl text-starlight">{emptyMessage}</p>
      </section>
    );
  }

  const step = (delta: number) => {
    setSelectedIndex((current) => {
      if (current === null) return current;
      return (current + delta + count) % count;
    });
  };

  return (
    <section className="container-pc py-16" aria-labelledby={headingId}>
      {heading}

      <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 md:gap-6">
        {photos.map((photo, index) => (
          <li key={photo.id}>
            <button
              type="button"
              aria-label={`Ampliar imagen: ${photo.content.title}`}
              onClick={() => setSelectedIndex(index)}
              className="group relative block w-full overflow-hidden rounded-2xl border border-line bg-night text-left focus-visible:outline-2 focus-visible:[outline-offset:2px] focus-visible:outline-ember"
            >
              <div className="relative overflow-hidden">
                <img
                  src={photo.content.imageUrl}
                  alt={photo.content.imageAlt}
                  width={photo.content.imageWidth}
                  height={photo.content.imageHeight}
                  loading="lazy"
                  decoding="async"
                  className="aspect-[4/3] w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105 group-focus-visible:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100 motion-reduce:group-focus-visible:scale-100"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-void via-void/40 to-transparent opacity-0 transition-opacity duration-500 ease-out group-hover:opacity-100 group-focus-visible:opacity-100 motion-reduce:transition-none"
                />
                <div className="pointer-events-none absolute inset-x-0 bottom-0 translate-y-2 p-4 opacity-0 transition-[opacity,transform] duration-500 ease-out group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:opacity-100 motion-reduce:translate-y-0 motion-reduce:transition-none">
                  <p className="font-display text-base uppercase leading-tight text-starlight md:text-lg">
                    {photo.content.title}
                  </p>
                  {photo.content.caption ? (
                    <p className="mt-1 text-xs leading-relaxed text-starlight/80">
                      {photo.content.caption}
                    </p>
                  ) : null}
                  <p className="mt-1 text-xs text-starlight/70">{photo.content.credit}</p>
                </div>
              </div>
            </button>
          </li>
        ))}
      </ul>

      <dialog
        ref={dialogRef}
        aria-label={
          selectedPhoto
            ? `Foto del proceso: ${selectedPhoto.content.title}`
            : "Fotos del proceso"
        }
        onClose={() => setSelectedIndex(null)}
        onClick={(event) => {
          if (event.target === event.currentTarget) setSelectedIndex(null);
        }}
        className="m-auto max-h-[calc(100svh-2rem)] w-[min(94vw,76rem)] max-w-none overflow-y-auto overscroll-contain bg-transparent p-0 text-starlight backdrop:bg-void/85"
      >
        {selectedPhoto && selectedIndex !== null ? (
          <div className="relative rounded-2xl border border-line bg-night p-4 shadow-2xl md:p-6">
            <div className="flex items-center justify-between gap-4">
              <p className="eyebrow text-starlight/70">Fotos del proceso</p>
              <button
                type="button"
                onClick={() => setSelectedIndex(null)}
                className="rounded-full border border-line px-4 py-1.5 text-xs text-starlight transition-colors hover:border-ember hover:text-ember focus-visible:outline-2 focus-visible:[outline-offset:2px] focus-visible:outline-ember motion-reduce:transition-none"
              >
                Cerrar
              </button>
            </div>

            <figure className="mt-3">
              <div className="flex items-center gap-3">
                {count > 1 ? (
                  <button
                    type="button"
                    aria-label="Imagen anterior"
                    onClick={() => step(-1)}
                    className="shrink-0 rounded-full border border-line px-3 py-2 text-starlight transition-colors hover:border-ember hover:text-ember focus-visible:outline-2 focus-visible:[outline-offset:2px] focus-visible:outline-ember motion-reduce:transition-none"
                  >
                    <span aria-hidden="true">←</span>
                  </button>
                ) : null}
                <img
                  src={selectedPhoto.content.imageUrl}
                  alt={selectedPhoto.content.imageAlt}
                  width={selectedPhoto.content.imageWidth}
                  height={selectedPhoto.content.imageHeight}
                  decoding="async"
                  className="mx-auto max-h-[76vh] w-auto min-w-0 max-w-full object-contain"
                />
                {count > 1 ? (
                  <button
                    type="button"
                    aria-label="Imagen siguiente"
                    onClick={() => step(1)}
                    className="shrink-0 rounded-full border border-line px-3 py-2 text-starlight transition-colors hover:border-ember hover:text-ember focus-visible:outline-2 focus-visible:[outline-offset:2px] focus-visible:outline-ember motion-reduce:transition-none"
                  >
                    <span aria-hidden="true">→</span>
                  </button>
                ) : null}
              </div>
              <figcaption className="mt-4 flex flex-col gap-1">
                <h3 className="font-display text-lg uppercase leading-tight text-starlight md:text-xl">
                  {selectedPhoto.content.title}
                </h3>
                {selectedPhoto.content.caption ? (
                  <p className="max-w-prose text-sm leading-relaxed text-muted">
                    {selectedPhoto.content.caption}
                  </p>
                ) : null}
                <p className="text-xs text-muted">{selectedPhoto.content.credit}</p>
              </figcaption>
            </figure>

            <p className="mt-3 text-center text-xs text-muted" aria-live="polite">
              {selectedIndex + 1} / {count}
            </p>
          </div>
        ) : null}
      </dialog>
    </section>
  );
}
