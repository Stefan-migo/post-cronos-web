"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";

/**
 * Rooms accordion (S18): a three-panel horizontal gallery modelled on the React
 * Bits `AccordionGallery`.
 *
 * DEVIATION (L16): the reference ships `gsap` to animate `flex-grow`, a small
 * tilt on the inactive panels, a parallax drift and a grayscale filter. On three
 * panels every one of those is a CSS transition, so the dependency is not added.
 *
 * Two deliberate differences from the reference:
 * - Every panel is a real link to its room page (S19), so a click navigates
 *   immediately instead of activating the panel first and swallowing the click.
 * - The expanded panel shows the room title and its summary, not a one-line
 *   caption, and the collapsed ones keep the number plus a vertical label.
 *
 * The expansion is a visual affordance, not an ARIA control: the links carry no
 * `aria-expanded`, and every one of them is named after its room. Below `md` the
 * panels stack as cards that always show title and summary, so nothing depends
 * on hover.
 */

export interface AccordionGalleryItem {
  /** Stable key: the room slug. */
  slug: string;
  number: number;
  href: string;
  title: string;
  summary: string;
  /**
   * Photographs stay optional because the room contract keeps them optional
   * until the CMS media library exists: without one the panel renders a plain
   * gradient instead of a broken frame.
   */
  imageUrl?: string;
  imageAlt?: string;
  imageWidth?: number;
  imageHeight?: number;
}

const label = (value: number) => String(value).padStart(2, "0");

/** Static class pairs so Tailwind sees both branches at build time. */
const EXPANDED_PANEL = "md:grow md:basis-0";
const COLLAPSED_PANEL = "md:grow-0 md:basis-24";
const EXPANDED_FRAME =
  "md:[transform:perspective(1600px)_rotateY(0deg)] border-ember/40";
const COLLAPSED_FRAME =
  "md:[transform:perspective(1600px)_rotateY(7deg)] border-line";

export function AccordionGallery({ items }: { items: AccordionGalleryItem[] }) {
  const [active, setActive] = useState(0);

  if (items.length === 0) return null;

  return (
    <ul
      role="list"
      className="flex flex-col gap-4 md:h-[32rem] md:flex-row md:items-stretch md:gap-3"
    >
      {items.map((item, index) => {
        const expanded = index === active;
        const ratio =
          item.imageWidth && item.imageHeight
            ? `${item.imageWidth} / ${item.imageHeight}`
            : "16 / 9";

        return (
          <li
            key={item.slug}
            className={`min-w-0 transition-[flex-grow,flex-basis] duration-500 ease-out motion-reduce:transition-none ${
              expanded ? EXPANDED_PANEL : COLLAPSED_PANEL
            }`}
          >
            <Link
              href={item.href}
              aria-label={`Sala ${label(item.number)}: ${item.title}`}
              onMouseEnter={() => setActive(index)}
              onFocus={() => setActive(index)}
              className={`relative block h-full overflow-hidden rounded-2xl border bg-void transition-[border-color,transform] duration-500 ease-out focus-visible:outline-2 focus-visible:[outline-offset:-3px] focus-visible:outline-ember motion-reduce:transition-none ${
                expanded ? EXPANDED_FRAME : COLLAPSED_FRAME
              }`}
            >
              <div
                className="relative w-full overflow-hidden md:absolute md:inset-0 md:h-full"
                style={{ aspectRatio: ratio }}
              >
                {item.imageUrl ? (
                  <Image
                    src={item.imageUrl}
                    alt={item.imageAlt ?? ""}
                    fill
                    sizes="(min-width: 768px) 45vw, 100vw"
                    className={`object-cover object-center transition-[filter,transform] duration-700 ease-out motion-reduce:transition-none ${
                      expanded ? "md:scale-100 md:grayscale-0" : "md:scale-105 md:grayscale"
                    }`}
                  />
                ) : (
                  <div
                    aria-hidden="true"
                    className="h-full w-full bg-gradient-to-br from-dust via-night to-void"
                  />
                )}
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-void via-void/25 to-transparent md:via-void/45"
                />
              </div>

              <span
                aria-hidden="true"
                className="absolute left-4 top-4 font-display text-2xl leading-none text-starlight/85 md:text-3xl"
              >
                {label(item.number)}
              </span>

              <span
                aria-hidden="true"
                className={`pointer-events-none absolute inset-0 hidden items-center justify-center transition-opacity duration-500 motion-reduce:transition-none md:flex ${
                  expanded ? "md:opacity-0" : "md:opacity-100"
                }`}
              >
                <span className="font-display text-lg uppercase tracking-[0.25em] text-starlight [writing-mode:vertical-rl]">
                  {item.title}
                </span>
              </span>

              <div
                className={`relative p-5 transition-[opacity,transform] duration-500 ease-out motion-reduce:transition-none md:absolute md:inset-x-0 md:bottom-0 md:p-6 ${
                  expanded
                    ? "md:translate-y-0 md:opacity-100"
                    : "md:translate-y-3 md:opacity-0"
                }`}
              >
                <h3 className="font-display text-2xl uppercase leading-none text-starlight">
                  {item.title}
                </h3>
                <p className="mt-3 max-w-md text-sm leading-relaxed text-muted">{item.summary}</p>
              </div>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
