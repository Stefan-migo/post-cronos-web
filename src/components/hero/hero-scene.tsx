"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { PostCronosSymbol } from "@/components/brand/post-cronos-symbol";
import { PostCronosWordmark } from "@/components/brand/post-cronos-wordmark";
import { BeamLayer, type Beam } from "@/components/hero/beam-layer";
import { heroActions } from "@/lib/navigation";

const MAX_REPULSION_X = 26;
const MAX_REPULSION_Y = 16;
const REPULSION_EASING = 0.055;

function clamp(value: number, limit: number): number {
  return Math.max(-limit, Math.min(limit, value));
}

/**
 * The hero: layered scene, mouse-reactive helmet, light beam from the visor.
 *
 * Interaction rules, all of them deliberate:
 * - Repulsion is soft, bounded and eased, so the helmet never chases the cursor.
 * - It only runs with a fine pointer and without `prefers-reduced-motion`.
 * - Informative text and buttons never move: only the helmet wrapper transforms.
 * - The beam is recomputed from layout on resize, so it stays pointed at the
 *   mark at every viewport instead of being a fixed decoration.
 */
export function HeroScene({
  tagline,
  eyebrow,
  helmetSrc,
}: {
  tagline: string;
  eyebrow: string;
  helmetSrc?: string;
}) {
  const shellRef = useRef<HTMLElement | null>(null);
  const markRef = useRef<HTMLDivElement | null>(null);
  const visorRef = useRef<HTMLSpanElement | null>(null);
  const helmetRef = useRef<HTMLDivElement | null>(null);
  const [beam, setBeam] = useState<Beam | null>(null);

  const measure = useCallback(() => {
    const shell = shellRef.current;
    const mark = markRef.current;
    const visor = visorRef.current;
    if (!shell || !mark || !visor) return;

    const shellRect = shell.getBoundingClientRect();
    const visorRect = visor.getBoundingClientRect();
    const markRect = mark.getBoundingClientRect();
    if (shellRect.width === 0) return;

    const next: Beam = {
      x1: Math.round(visorRect.left - shellRect.left + visorRect.width / 2),
      y1: Math.round(visorRect.top - shellRect.top + visorRect.height / 2),
      x2: Math.round(markRect.left - shellRect.left + markRect.width / 2),
      y2: Math.round(markRect.top - shellRect.top + markRect.height / 2),
    };

    setBeam((current) =>
      current &&
      current.x1 === next.x1 &&
      current.y1 === next.y1 &&
      current.x2 === next.x2 &&
      current.y2 === next.y2
        ? current
        : next,
    );
  }, []);

  useEffect(() => {
    measure();
    const shell = shellRef.current;
    if (!shell || typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", measure);
      return () => window.removeEventListener("resize", measure);
    }
    const observer = new ResizeObserver(() => measure());
    observer.observe(shell);
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [measure]);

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
      className="relative isolate flex min-h-[100svh] flex-col overflow-hidden bg-void"
      aria-labelledby="hero-title"
    >
      {/* 1. star field */}
      <div className="pointer-events-none absolute inset-0 -z-20 overflow-hidden">
        <Image
          src="/hero/campo-estrellado.jpg"
          alt=""
          fill
          sizes="100vw"
          loading="eager"
          unoptimized={false}
          className="object-cover object-center"
        />
        <div className="absolute -left-[20%] top-[-30%] h-[70vh] w-[70vh] rounded-full bg-[radial-gradient(circle,rgba(142,124,195,0.16),transparent_65%)] blur-2xl" />
        <div className="absolute -right-[10%] bottom-[-25%] h-[60vh] w-[60vh] rounded-full bg-[radial-gradient(circle,rgba(240,220,178,0.1),transparent_65%)] blur-2xl" />
        <div className="absolute inset-0 bg-[linear-gradient(to_bottom,rgba(4,5,10,0.45),rgba(4,5,10,0.12)_35%,rgba(4,5,10,0.85))]" />
      </div>

      {/* 2. oversized symbol, semi-transparent */}
      <div className="pointer-events-none absolute left-1/2 top-[46%] -z-10 w-[130vw] max-w-[1100px] -translate-x-1/2 -translate-y-1/2 text-starlight/[0.07] md:left-[58%] md:w-[62vw]">
        <div className="animate-drift-slower">
          <PostCronosSymbol className="h-auto w-full" strokeWidth={2.4} />
        </div>
      </div>

      {/* 5. beam from the visor toward the mark */}
      {beam ? <BeamLayer beam={beam} /> : null}

      <div className="container-pc relative z-10 flex min-h-[100svh] flex-col justify-between pb-12 pt-28 md:pb-16 md:pt-32">
        {/* 3. wordmark */}
        <div ref={markRef} className="w-[min(70vw,30rem)] md:w-[min(38vw,32rem)]">
          <div className="animate-drift-slow text-starlight">
            <PostCronosWordmark className="h-auto w-full" />
          </div>
        </div>

        <div className="mt-16 grid items-end gap-10 md:mt-8 md:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] md:gap-8">
          <div>
            <p className="eyebrow mb-5">{eyebrow}</p>
            <h1 id="hero-title" className="display-lg max-w-[18ch] text-starlight">
              {tagline}
            </h1>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                href={heroActions[0].href}
                className="inline-flex items-center justify-center rounded-full bg-ember px-6 py-3 text-sm font-medium text-void transition-colors hover:bg-starlight focus-visible:bg-starlight"
              >
                {heroActions[0].label}
              </Link>
              <Link
                href={heroActions[1].href}
                className="inline-flex items-center justify-center rounded-full border border-line px-6 py-3 text-sm font-medium text-starlight transition-colors hover:border-ember hover:text-ember"
              >
                {heroActions[1].label}
              </Link>
            </div>
          </div>

          {/* 4. helmet */}
          <div className="flex flex-col items-center md:items-end">
            <div ref={helmetRef} className="w-[min(74vw,23rem)] md:w-[min(38vw,34rem)]">
              <div className="animate-bob relative">
                <Image
                  src={helmetSrc ?? "/hero/casco.png"}
                  alt=""
                  aria-hidden="true"
                  width={1261}
                  height={1247}
                  sizes="(min-width: 768px) 38vw, 74vw"
                  loading="eager"
                  fetchPriority="high"
                  unoptimized={Boolean(helmetSrc)}
                  className="h-auto w-full select-none drop-shadow-[0_24px_64px_rgba(0,0,0,0.45)]"
                  draggable={false}
                />
                {/* Beam origin: the visor centre of the helmet artwork. */}
                <span
                  ref={visorRef}
                  aria-hidden="true"
                  className="pointer-events-none absolute left-1/2 top-[52%] block h-0 w-0"
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="pointer-events-none absolute bottom-6 left-1/2 hidden -translate-x-1/2 flex-col items-center gap-2 md:flex">
        <span className="text-[0.625rem] uppercase tracking-meta text-muted">Desplazate</span>
        <span className="h-10 w-px bg-gradient-to-b from-muted/60 to-transparent" />
      </div>
    </section>
  );
}
