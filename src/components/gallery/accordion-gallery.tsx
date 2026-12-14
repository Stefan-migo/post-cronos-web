"use client";

import Image from "next/image";
import Link from "next/link";
import { useId, useState } from "react";

/**
 * Rooms accordion (S18, S24): a three-panel horizontal gallery from `md` up and
 * a vertical accordion below it, modelled on the React Bits `AccordionGallery`.
 *
 * DEVIATION (L16): the reference ships `gsap` to animate `flex-grow`, a small
 * tilt on the inactive panels, a parallax drift and a grayscale filter. On three
 * panels every one of those is a CSS transition, so the dependency is not added.
 *
 * Two deliberate differences from the reference:
 * - Every panel navigates to its room page (S19): on `md+` a full-panel overlay
 *   link, below `md` the call to action inside the expanded body.
 * - The expanded panel shows the room title and its summary, not a one-line
 *   caption, and the collapsed desktop ones keep the number plus a vertical
 *   label.
 *
 * Two modes, one DOM. The panel holds a single image, a single title and a
 * single summary; only CSS decides what each member looks like:
 * - `md+`: the image fills the panel, the title and the summary sit over its
 *   bottom edge, and hovering or focusing the overlay link expands the panel.
 * - below `md`: the panel is a bar with the image behind it. The bar is a
 *   `button` (never a link, and nothing interactive is nested inside a link)
 *   that expands one panel at a time through a `grid-template-rows: 0fr → 1fr`
 *   transition, revealing an image band, the summary and the CTA link.
 *
 * The desktop expansion stays a visual affordance on the link, so the link
 * carries no `aria-expanded`; `aria-expanded` lives on the mobile button only.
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

/** Collapsed mobile bar: the number and the title share this line. */
const MOBILE_BAR = "h-[4.75rem]";
const EXPANDED_PANEL =
  "md:grow md:basis-0 md:border-ember/40 md:[transform:perspective(1600px)_rotateY(0deg)]";
const COLLAPSED_PANEL =
  "md:grow-0 md:basis-24 md:[transform:perspective(1600px)_rotateY(7deg)]";
const OPEN_BODY = "grid-rows-[1fr]";
const CLOSED_BODY = "grid-rows-[0fr]";

export function AccordionGallery({
  items,
  ctaLabel,
  numberLabel,
}: {
  items: AccordionGalleryItem[];
  /** Editorial call to action shown inside the expanded mobile panel. */
  ctaLabel: string;
  /** Editorial prefix of the room number (siteSettings.roomNumberLabel). */
  numberLabel: string;
}) {
  /**
   * `active` is the desktop expansion, driven by hover and focus on the panel
   * link. `openMobile` drives the mobile accordion and can also be `null`,
   * because the header button collapses the open bar; the desktop row is never
   * without an expanded panel.
   */
  const [active, setActive] = useState(0);
  const [openMobile, setOpenMobile] = useState<number | null>(0);
  const baseId = useId();

  if (items.length === 0) return null;

  return (
    <ul
      role="list"
      className="flex flex-col gap-4 md:h-[32rem] md:flex-row md:items-stretch md:gap-3"
    >
      {items.map((item, index) => {
        const expanded = index === active;
        const open = openMobile === index;
        const bodyId = `${baseId}-${item.slug}`;
        const panelName = `${numberLabel} ${label(item.number)}: ${item.title}`;
        const ratio =
          item.imageWidth && item.imageHeight
            ? `${item.imageWidth} / ${item.imageHeight}`
            : "16 / 9";

        return (
          <li
            key={item.slug}
            className={`relative min-w-0 overflow-hidden rounded-2xl border border-line bg-void transition-[border-color,flex-grow,flex-basis,transform] duration-500 ease-out motion-reduce:transition-none ${
              expanded ? EXPANDED_PANEL : COLLAPSED_PANEL
            }`}
          >
            {/* The only image of the panel: desktop background and mobile bar. */}
            <div className="absolute inset-0 overflow-hidden">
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
              {/* Dark enough for the mobile bar and the text over it; the
                  desktop panel keeps today's lighter vertical ramp. */}
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-void via-void/80 to-void/55 md:via-void/45 md:to-transparent"
              />
            </div>

            <span
              aria-hidden="true"
              className={`absolute left-4 top-0 flex items-center font-display text-2xl leading-none text-starlight/85 ${MOBILE_BAR} md:top-4 md:h-auto md:text-3xl`}
            >
              {label(item.number)}
            </span>

            {/* Mobile header control. It is the collapsed bar itself, so the
                title below stays a single heading and no text is repeated. */}
            <button
              type="button"
              aria-expanded={open}
              aria-controls={bodyId}
              aria-label={panelName}
              onClick={() => setOpenMobile(open ? null : index)}
              className={`absolute inset-x-0 top-0 z-20 cursor-pointer rounded-t-2xl focus-visible:outline-2 focus-visible:[outline-offset:-3px] focus-visible:outline-ember md:hidden ${MOBILE_BAR}`}
            />

            <div
              className={`relative z-10 flex flex-col transition-[opacity,transform] duration-500 ease-out motion-reduce:transition-none md:absolute md:inset-x-0 md:bottom-0 md:p-6 ${
                expanded
                  ? "md:translate-y-0 md:opacity-100"
                  : "md:translate-y-3 md:opacity-0"
              }`}
            >
              <h3
                className={`flex items-center pl-14 pr-4 font-display text-lg uppercase leading-none text-starlight md:pl-0 md:pr-0 md:text-2xl ${MOBILE_BAR} md:h-auto`}
              >
                {item.title}
              </h3>

              <div
                id={bodyId}
                className={`grid transition-[grid-template-rows] duration-500 ease-out motion-reduce:transition-none md:block md:transition-none ${
                  open ? OPEN_BODY : CLOSED_BODY
                }`}
              >
                <div className="min-h-0 overflow-hidden md:overflow-visible">
                  {/* The image the expansion reveals: an empty band that follows
                      the room's own proportion (capped on wide phones) over the
                      shared background image, so nothing is duplicated, no
                      separate image is fetched and nothing pops open. */}
                  <div
                    aria-hidden="true"
                    className="max-h-56 w-full md:hidden"
                    style={{ aspectRatio: ratio }}
                  />
                  <p className="px-5 pb-4 pt-4 text-sm leading-relaxed text-muted md:mt-3 md:max-w-md md:px-0 md:pb-0 md:pt-0">
                    {item.summary}
                  </p>
                  <Link
                    href={item.href}
                    tabIndex={open ? undefined : -1}
                    aria-hidden={open ? undefined : true}
                    className="mx-5 mb-5 inline-flex items-center gap-3 rounded-full border border-line bg-void/40 px-5 py-2.5 text-sm font-medium text-starlight transition-colors hover:border-ember hover:text-ember focus-visible:outline-2 focus-visible:[outline-offset:2px] focus-visible:outline-ember motion-reduce:transition-none md:hidden"
                  >
                    {ctaLabel}
                    <span aria-hidden="true">→</span>
                    <span className="sr-only">: {item.title}</span>
                  </Link>
                </div>
              </div>
            </div>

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

            {/* Desktop full-panel link: the same navigation as before, now an
                overlay so the mobile button never sits inside a link. */}
            <Link
              href={item.href}
              aria-label={panelName}
              onMouseEnter={() => setActive(index)}
              onFocus={() => setActive(index)}
              className="absolute inset-0 z-30 hidden rounded-2xl focus-visible:outline-2 focus-visible:[outline-offset:-3px] focus-visible:outline-ember md:block"
            />
          </li>
        );
      })}
    </ul>
  );
}
