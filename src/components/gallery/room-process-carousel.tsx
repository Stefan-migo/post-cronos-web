"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type {
  KeyboardEvent as ReactKeyboardEvent,
  PointerEvent as ReactPointerEvent,
} from "react";
import type { ProcessPhotoDocument } from "@/content/types";

/**
 * Room process media (S5): one photograph renders alone without navigation;
 * two or more render a carousel with previous/next buttons, ArrowLeft /
 * ArrowRight keyboard support, pointer/touch swipe and a visible counter.
 * There is no autoplay and no auto-advance. Photo titles, captions and
 * credits are never shown as visible text; alt text and aria labels keep the
 * images accessible. Clicking an image still opens the native `<dialog>`
 * lightbox, which shows only the photograph, close control, navigation and
 * counter.
 */
interface RoomProcessCarouselProps {
  photos: ProcessPhotoDocument[];
  /** Accessible name of the region; photo title used only in aria labels. */
  label?: string;
}

const SWIPE_THRESHOLD = 40;

export function RoomProcessCarousel({ photos, label }: RoomProcessCarouselProps) {
  const count = photos.length;
  const [index, setIndex] = useState(0);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const pointerStartX = useRef<number | null>(null);
  const suppressClick = useRef(false);

  const safeIndex = count > 0 ? ((index % count) + count) % count : 0;
  const photo = photos[safeIndex];
  const lightboxPhoto =
    lightboxIndex === null || count === 0
      ? undefined
      : photos[Math.min(lightboxIndex, count - 1)];

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (lightboxIndex === null) {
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
  }, [lightboxIndex]);

  useEffect(() => {
    if (lightboxIndex === null) return;
    const dialog = dialogRef.current;
    // Only the modal dialog locks body scroll; the non-modal fallback is inline.
    if (!dialog || typeof dialog.showModal !== "function") return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [lightboxIndex]);

  const step = useCallback(
    (delta: number) => {
      setIndex((current) => {
        if (count <= 1) return 0;
        return (((current + delta) % count) + count) % count;
      });
    },
    [count],
  );

  const stepLightbox = useCallback(
    (delta: number) => {
      setLightboxIndex((current) => {
        if (current === null) return current;
        if (count <= 1) return 0;
        return (((current + delta) % count) + count) % count;
      });
    },
    [count],
  );

  if (count === 0 || !photo) return null;

  const openLightbox = (targetIndex: number) => {
    if (suppressClick.current) {
      suppressClick.current = false;
      return;
    }
    setLightboxIndex(targetIndex);
  };

  const handleKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (count < 2) return;
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      step(-1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      step(1);
    }
  };

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (count < 2) return;
    if (event.pointerType === "mouse" && event.button !== 0) return;
    pointerStartX.current = event.clientX;
    suppressClick.current = false;
  };

  const handlePointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (pointerStartX.current === null) return;
    const delta = event.clientX - pointerStartX.current;
    pointerStartX.current = null;
    if (Math.abs(delta) < SWIPE_THRESHOLD) return;
    suppressClick.current = true;
    step(delta < 0 ? 1 : -1);
  };

  const handlePointerCancel = () => {
    pointerStartX.current = null;
  };

  const handleDialogKeyDown = (event: ReactKeyboardEvent<HTMLDialogElement>) => {
    if (count < 2 || lightboxIndex === null) return;
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      stepLightbox(-1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      stepLightbox(1);
    }
  };

  const dialog = (
    <dialog
      ref={dialogRef}
      aria-label={
        lightboxPhoto
          ? `Foto del proceso${lightboxPhoto.content.title ? `: ${lightboxPhoto.content.title}` : ""}`
          : "Fotos del proceso"
      }
      onClose={() => setLightboxIndex(null)}
      onKeyDown={handleDialogKeyDown}
      onClick={(event) => {
        if (event.target === event.currentTarget) setLightboxIndex(null);
      }}
      className="m-auto max-h-[calc(100svh-2rem)] w-[min(94vw,76rem)] max-w-none overflow-y-auto overscroll-contain bg-transparent p-0 text-starlight backdrop:bg-void/85"
    >
      {lightboxPhoto && lightboxIndex !== null ? (
        <div className="relative rounded-2xl border border-line bg-night p-4 shadow-2xl md:p-6">
          <div className="flex items-center justify-between gap-4">
            <p className="eyebrow text-starlight/70">Fotos del proceso</p>
            <button
              type="button"
              onClick={() => setLightboxIndex(null)}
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
                  onClick={() => stepLightbox(-1)}
                  className="shrink-0 rounded-full border border-line px-3 py-2 text-starlight transition-colors hover:border-ember hover:text-ember focus-visible:outline-2 focus-visible:[outline-offset:2px] focus-visible:outline-ember motion-reduce:transition-none"
                >
                  <span aria-hidden="true">←</span>
                </button>
              ) : null}
              <img
                src={lightboxPhoto.content.imageUrl}
                alt={lightboxPhoto.content.imageAlt}
                width={lightboxPhoto.content.imageWidth}
                height={lightboxPhoto.content.imageHeight}
                decoding="async"
                sizes="(min-width: 1024px) 76rem, 94vw"
                className="mx-auto max-h-[76vh] w-auto min-w-0 max-w-full object-contain"
              />
              {count > 1 ? (
                <button
                  type="button"
                  aria-label="Imagen siguiente"
                  onClick={() => stepLightbox(1)}
                  className="shrink-0 rounded-full border border-line px-3 py-2 text-starlight transition-colors hover:border-ember hover:text-ember focus-visible:outline-2 focus-visible:[outline-offset:2px] focus-visible:outline-ember motion-reduce:transition-none"
                >
                  <span aria-hidden="true">→</span>
                </button>
              ) : null}
            </div>
          </figure>

          {count > 1 ? (
            <p className="mt-3 text-center text-xs text-muted" aria-live="polite">
              {lightboxIndex + 1} / {count}
            </p>
          ) : null}
        </div>
      ) : null}
    </dialog>
  );

  if (count === 1) {
    return (
      <>
        <figure className="max-w-4xl">
          <button
            type="button"
            aria-label={
              photo.content.title
                ? `Ampliar imagen: ${photo.content.title}`
                : "Ampliar imagen"
            }
            onClick={() => setLightboxIndex(0)}
            className="block w-full cursor-zoom-in overflow-hidden rounded-2xl border border-line bg-night focus-visible:outline-2 focus-visible:[outline-offset:2px] focus-visible:outline-ember"
          >
            <img
              src={photo.content.imageUrl}
              alt={photo.content.imageAlt}
              width={photo.content.imageWidth}
              height={photo.content.imageHeight}
              loading="lazy"
              decoding="async"
              sizes="(min-width: 1024px) 56rem, 100vw"
              draggable={false}
              className="h-auto max-h-[72vh] w-full object-contain"
            />
          </button>
        </figure>
        {dialog}
      </>
    );
  }

  return (
    <>
      <div
        role="region"
        aria-roledescription="carrusel"
        aria-label={
          label ? `${label}: fotografías del proceso` : "Fotografías del proceso"
        }
        tabIndex={0}
        onKeyDown={handleKeyDown}
        className="rounded-2xl border border-line bg-night focus-visible:outline-2 focus-visible:[outline-offset:2px] focus-visible:outline-ember"
      >
        <div
          className="relative aspect-[4/3] w-full touch-pan-y overflow-hidden rounded-2xl"
          onPointerDown={handlePointerDown}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerCancel}
          onPointerLeave={handlePointerCancel}
        >
          <button
            type="button"
            aria-label={
              photo.content.title
                ? `Ampliar imagen: ${photo.content.title}`
                : "Ampliar imagen"
            }
            onClick={() => openLightbox(safeIndex)}
            className="absolute inset-0 block h-full w-full cursor-zoom-in focus-visible:outline-2 focus-visible:[outline-offset:-2px] focus-visible:outline-ember"
          >
            <img
              src={photo.content.imageUrl}
              alt={photo.content.imageAlt}
              width={photo.content.imageWidth}
              height={photo.content.imageHeight}
              loading="lazy"
              decoding="async"
              sizes="(min-width: 1024px) 72rem, 100vw"
              draggable={false}
              className="h-full w-full object-contain"
            />
          </button>

          <button
            type="button"
            aria-label="Imagen anterior"
            onClick={() => step(-1)}
            className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full border border-line bg-void/70 px-3 py-2 text-starlight transition-colors hover:border-ember hover:text-ember focus-visible:outline-2 focus-visible:[outline-offset:2px] focus-visible:outline-ember motion-reduce:transition-none"
          >
            <span aria-hidden="true">←</span>
          </button>
          <button
            type="button"
            aria-label="Imagen siguiente"
            onClick={() => step(1)}
            className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full border border-line bg-void/70 px-3 py-2 text-starlight transition-colors hover:border-ember hover:text-ember focus-visible:outline-2 focus-visible:[outline-offset:2px] focus-visible:outline-ember motion-reduce:transition-none"
          >
            <span aria-hidden="true">→</span>
          </button>
        </div>

        <p className="mt-4 text-center text-xs text-muted" aria-live="polite">
          {safeIndex + 1} / {count}
        </p>
      </div>
      {dialog}
    </>
  );
}
