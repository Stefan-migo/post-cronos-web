"use client";

import { useEffect, useRef, type CSSProperties, type ElementType, type ReactNode } from "react";

/**
 * Entrance reveal for one block of a page.
 *
 * The hidden state lives in CSS (`[data-reveal]` in `globals.css`), and both
 * `prefers-reduced-motion: reduce` and `scripting: none` reset it there, so a
 * block can never stay invisible because motion is unwanted or JavaScript never
 * ran. This component only observes: the first time the block enters the
 * viewport it flips the attribute and stops observing, because the reveal is a
 * one-shot, not a loop.
 *
 * `delay` is the cascade position; each step adds ~110ms (see globals.css).
 */
type RevealTag = "div" | "figure" | "section";

export function Reveal({
  children,
  delay = 0,
  className = "",
  as = "div",
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
  /** Keep the original semantics: a plan card stays a `<figure>`, not a div. */
  as?: RevealTag;
}) {
  const ref = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;

    /* No observer means no way to reveal, so show the block rather than hide it. */
    if (typeof IntersectionObserver === "undefined") {
      node.dataset.reveal = "in";
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          node.dataset.reveal = "in";
          observer.disconnect();
        }
      },
      { rootMargin: "0px 0px -10% 0px", threshold: 0.12 },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const Tag = as as ElementType;

  return (
    <Tag
      ref={ref}
      data-reveal=""
      className={className}
      style={{ "--reveal-delay": delay } as CSSProperties}
    >
      {children}
    </Tag>
  );
}
