"use client";

import { useEffect, useState, type MouseEvent } from "react";

/**
 * Discreet scroll cue at the bottom of the hero.
 *
 * It follows the `#muestra` anchor so the page still works without JavaScript
 * and the browser can honour `scroll-margin-top`. With JavaScript it scrolls
 * smoothly unless the visitor asked for reduced motion. Once the page starts
 * scrolling it gets out of the way; the wrapper keeps its height so hiding the
 * arrow never shifts the layout.
 */
export function ScrollCue({ targetId = "muestra" }: { targetId?: string }) {
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    const update = () => setHidden(window.scrollY > 8);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);

  function handleClick(event: MouseEvent<HTMLAnchorElement>) {
    const target = document.getElementById(targetId);
    if (!target) return;

    event.preventDefault();
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    target.scrollIntoView({
      behavior: reducedMotion ? "auto" : "smooth",
      block: "start",
    });
  }

  return (
    <div
      className="flex h-10 items-center justify-center"
      aria-hidden={hidden || undefined}
    >
      {hidden ? null : (
        <a
          href={`#${targetId}`}
          aria-label="Ir a la presentación"
          onClick={handleClick}
          className="scroll-cue inline-flex h-10 w-10 items-center justify-center rounded-full border border-starlight/25 bg-void/35 text-starlight/80 backdrop-blur-sm transition-colors hover:border-ember hover:text-ember focus-visible:border-ember focus-visible:text-ember"
        >
          <span aria-hidden="true" className="animate-scroll-cue inline-flex">
            <svg
              viewBox="0 0 24 24"
              className="h-4 w-4"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              focusable="false"
            >
              <path d="M12 5v14" />
              <path d="m6 13 6 6 6-6" />
            </svg>
          </span>
        </a>
      )}
    </div>
  );
}
