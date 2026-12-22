"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import { PostCronosLogotype } from "@/components/brand/post-cronos-logotype";
import { HERO_PARTNERS } from "@/components/hero/hero-partners";
import { ScrollCue } from "@/components/hero/scroll-cue";
import { StarSky } from "@/components/hero/star-sky";

/**
 * Mouse response, tuned to read as floating rather than as tracking: a wide
 * travel (the helmet visibly leans) covered slowly (the easing is low, so it
 * takes about a second to settle and never snaps to the cursor).
 */
const MAX_REPULSION_X = 40;
const MAX_REPULSION_Y = 26;
const REPULSION_EASING = 0.035;

function clamp(value: number, limit: number): number {
  return Math.max(-limit, Math.min(limit, value));
}

/**
 * The hero: the star sky, the flat isotype blown up until only its upper half
 * fits in the frame, the helmet anchored bottom-left and the official logotype
 * centred against the screen width.
 *
 * The helmet shifts slightly left without clipping its roots; its height and
 * the logotype scale with the viewport through `clamp`, so a narrower desktop
 * never pushes the wordmark off screen.
 *
 * The entrance is choreographed in `globals.css` (curtain, sky, isotype,
 * glyphs, helmet, partners), each element with its own timing.
 *
 * There is no headline, subtitle or call to action, so the `<h1>` stays as
 * screen-reader-only text: the page keeps its accessible name and its SEO
 * heading without putting copy on the artwork. The partner marks link out to
 * their official sites and the scroll cue jumps to the presentation.
 */
export function HeroScene({
  tagline,
  helmetSrc,
  backgroundSrc,
}: {
  tagline: string;
  helmetSrc?: string;
  backgroundSrc?: string;
}) {
  const shellRef = useRef<HTMLElement | null>(null);
  const helmetRef = useRef<HTMLDivElement | null>(null);
  const resolvedBackgroundSrc = backgroundSrc?.trim() || undefined;

  useEffect(() => {
    const shell = shellRef.current;
    const helmet = helmetRef.current;
    if (!shell || !helmet) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const finePointer = window.matchMedia("(pointer: fine)");

    const clear = () => {
      helmet.style.transform = "";
    };

    if (reducedMotion.matches || !finePointer.matches) {
      clear();
      return;
    }

    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;
    let frame = 0;

    const tick = () => {
      currentX += (targetX - currentX) * REPULSION_EASING;
      currentY += (targetY - currentY) * REPULSION_EASING;
      helmet.style.transform = `translate3d(${currentX.toFixed(2)}px, ${currentY.toFixed(2)}px, 0)`;

      const settled =
        Math.abs(targetX - currentX) < 0.05 &&
        Math.abs(targetY - currentY) < 0.05 &&
        targetX === 0 &&
        targetY === 0;

      frame = settled ? 0 : requestAnimationFrame(tick);
    };

    const start = () => {
      if (frame === 0) frame = requestAnimationFrame(tick);
    };

    const onPointerMove = (event: PointerEvent) => {
      const rect = shell.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;
      const normalizedX = (event.clientX - centerX) / (rect.width / 2 || 1);
      const normalizedY = (event.clientY - centerY) / (rect.height / 2 || 1);
      targetX = clamp(-normalizedX * MAX_REPULSION_X, MAX_REPULSION_X);
      targetY = clamp(-normalizedY * MAX_REPULSION_Y, MAX_REPULSION_Y);
      start();
    };

    const onPointerLeave = () => {
      targetX = 0;
      targetY = 0;
      start();
    };

    shell.addEventListener("pointermove", onPointerMove, { passive: true });
    shell.addEventListener("pointerleave", onPointerLeave, { passive: true });

    const onMotionPreferenceChange = () => {
      if (reducedMotion.matches) {
        if (frame) cancelAnimationFrame(frame);
        frame = 0;
        currentX = 0;
        currentY = 0;
        targetX = 0;
        targetY = 0;
        clear();
      }
    };
    reducedMotion.addEventListener("change", onMotionPreferenceChange);

    return () => {
      shell.removeEventListener("pointermove", onPointerMove);
      shell.removeEventListener("pointerleave", onPointerLeave);
      reducedMotion.removeEventListener("change", onMotionPreferenceChange);
      if (frame) cancelAnimationFrame(frame);
      clear();
    };
  }, []);

  return (
    <section
      ref={shellRef}
      className="relative isolate flex min-h-[calc(100svh-var(--site-header-height))] flex-col overflow-hidden bg-void"
      aria-labelledby="hero-title"
    >
      {/* 1. star sky. The editorial background image replaces the local sky
          variants when set; without it the two hand-made variants share a
          `srcset` (the site runs with Next image optimisation off, so the
          browser is given the sizes it needs instead of one file stretched to
          every device pixel ratio). */}
      <div className="pointer-events-none absolute inset-0 -z-20 overflow-hidden">
        {resolvedBackgroundSrc ? (
          <img
            src={resolvedBackgroundSrc}
            alt=""
            aria-hidden="true"
            draggable={false}
            fetchPriority="high"
            className="pc-hero-sky absolute inset-0 h-full w-full object-cover object-center"
          />
        ) : (
          <img
            src="/hero/cielo-1600.jpg"
            srcSet="/hero/cielo-1600.jpg 1600w, /hero/cielo-3200.jpg 3200w"
            sizes="100vw"
            alt=""
            aria-hidden="true"
            draggable={false}
            fetchPriority="high"
            className="pc-hero-sky absolute inset-0 h-full w-full object-cover object-center"
          />
        )}
        <div className="absolute inset-0 bg-[linear-gradient(to_bottom,rgba(4,5,10,0.55),rgba(4,5,10,0.1)_38%,rgba(4,5,10,0.88))]" />
        <StarSky src={resolvedBackgroundSrc} />
      </div>

      {/* 2. the flat isotype, no stroke, scaled past the frame on purpose: only
          its upper half is meant to be visible, as a sky-sized watermark. */}
      <div className="pc-hero-isotype pointer-events-none absolute inset-x-0 top-0 -z-10 flex justify-center">
        <img
          src="/brand/isotipo-plano-blanco.svg"
          alt=""
          aria-hidden="true"
          draggable={false}
          className="animate-drift-slower h-[150vh] w-auto max-w-none -translate-y-[7%] opacity-[0.07] md:h-[168vh]"
        />
      </div>

      {/* The section carries no visible copy, so the heading stays for assistive
          technology and for the page's document outline. */}
      <h1 id="hero-title" className="sr-only">
        {tagline}
      </h1>

      <div className="container-pc relative z-10 flex flex-1 flex-col pb-8 pt-10 md:pb-12 md:pt-14">
        {/* 3. official logotype, centred against the screen width. On desktop
            its height is bounded by the viewport (15vh, up to 8.75rem = 50rem
            of width at 5.7:1), and the 7rem offset eases off on short screens,
            so the hero keeps fitting the fold on a 768px-tall laptop. */}
        <div className="mt-6 flex justify-center md:mt-[clamp(1.5rem,12vh,7rem)]">
          <PostCronosLogotype className="pc-logotype h-auto w-[min(72vw,17rem)] text-starlight md:h-[clamp(4.5rem,15vh,8.75rem)] md:w-auto" />
        </div>

        {/* 4. helmet bottom-left, against the partners bottom-right. The row
            wraps on narrower desktop widths so the two groups never overlap. */}
        <div className="mt-auto flex flex-col items-center gap-10 pt-10 md:flex-row md:flex-wrap md:items-end md:justify-between md:gap-8 md:pt-0">
          <div className="pc-hero-helmet md:-ml-[clamp(0rem,2vw,2rem)]">
            <div ref={helmetRef} className="w-[min(50vw,12rem)] md:w-auto">
              <div className="animate-bob">
                <Image
                  src={helmetSrc ?? "/hero/casco-transparente.png"}
                  alt=""
                  aria-hidden="true"
                  width={1050}
                  height={1464}
                  sizes="(min-width: 768px) 34vw, 50vw"
                  loading="eager"
                  fetchPriority="high"
                  unoptimized={Boolean(helmetSrc)}
                  className="h-auto w-[min(50vw,12rem)] select-none drop-shadow-[0_30px_70px_rgba(0,0,0,0.5)] md:h-[min(50vh,34rem)] md:w-auto"
                  draggable={false}
                />
              </div>
            </div>
          </div>

          <ul className="pc-hero-partners flex flex-wrap items-center justify-center gap-4 sm:gap-6 md:ml-auto md:gap-10">
            {HERO_PARTNERS.map((partner) => {
              const mark = (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={partner.src}
                  alt={partner.label}
                  draggable={false}
                  className={`w-auto ${partner.height}`}
                />
              );

              return (
                <li key={partner.src}>
                  {partner.href ? (
                    <a
                      href={partner.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={partner.label}
                      className="inline-flex items-center rounded-sm opacity-75 transition-opacity hover:opacity-100 focus-visible:opacity-100"
                    >
                      {mark}
                    </a>
                  ) : (
                    <span className="inline-flex items-center opacity-75">{mark}</span>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      </div>

      {/* 5. scroll cue, in flow at the bottom so it never covers the helmet or
          the partner marks on mobile or short viewports. */}
      <div className="relative z-10 flex justify-center pb-5 md:pb-6">
        <ScrollCue />
      </div>

      {/* 6. the curtain the whole scene is revealed from */}
      <div aria-hidden="true" className="pc-hero-curtain pointer-events-none absolute inset-0 z-20 bg-void opacity-0" />
    </section>
  );
}
