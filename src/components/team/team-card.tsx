"use client";

import { useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import type { TeamDocument } from "@/content/types";
import { cardAspectRatio } from "./card-ratio";
import { hasBackContent } from "./visible-team";
import styles from "./team-card.module.css";

const fields = [
  "radial-gradient(ellipse at 18% 18%, color-mix(in srgb, var(--color-dystopia) 48%, transparent), transparent 58%), linear-gradient(145deg, var(--color-night), var(--color-dust))",
  "radial-gradient(ellipse at 82% 22%, color-mix(in srgb, var(--color-solar) 34%, transparent), transparent 58%), linear-gradient(145deg, var(--color-void), var(--color-night))",
  "radial-gradient(ellipse at 28% 78%, color-mix(in srgb, var(--color-ember) 32%, transparent), transparent 56%), linear-gradient(145deg, var(--color-dust), var(--color-night))",
];

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter((part) => part.length > 0)
    .slice(0, 2)
    .map((part) => Array.from(part)[0])
    .join("")
    .toLocaleUpperCase("es");
}

function fieldIndex(id: string): number {
  let hash = 0;
  for (const character of id) hash = (hash * 31 + character.charCodeAt(0)) >>> 0;
  return hash % fields.length;
}

export function TeamCard({
  member,
  open,
  onToggle,
  entranceDelay,
}: {
  member: TeamDocument;
  open: boolean;
  onToggle: () => void;
  entranceDelay: number;
}) {
  const revealRef = useRef<HTMLElement | null>(null);
  const [revealed, setRevealed] = useState(false);
  const backId = `team-back-${member.id}`;
  /* Two sizes only: portrait (3:4) and square (1:1). Anything the CMS still
     carries from the retired landscape ratio falls back to the square card. */
  const heightRatio = cardAspectRatio(member.content.cardRatio);
  const name = member.content.name.trim();
  const imageAlt = member.content.imageAlt?.trim() || name;
  const role = member.content.role.trim();
  const statement = member.content.statement.trim();
  const websiteUrl = member.content.websiteUrl?.trim();
  const socialUrl = member.content.socialUrl?.trim();
  const canFlip = hasBackContent(member);
  const isOpen = canFlip && open;

  useEffect(() => {
    const element = revealRef.current;
    if (!element || typeof IntersectionObserver === "undefined") {
      setRevealed(true);
      return;
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry?.isIntersecting) {
        setRevealed(true);
        observer.disconnect();
      }
    }, { rootMargin: "0px 0px 80px 0px", threshold: 0.08 });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const wrapperStyle = { "--reveal-delay": `${entranceDelay}ms` } as CSSProperties;
  const cardStyle = {
    aspectRatio: heightRatio,
    "--team-field": fields[fieldIndex(member.id)],
  } as CSSProperties;

  const frontClass =
    "relative flex h-full w-full flex-col justify-between overflow-hidden rounded-sm border border-line bg-night p-5 text-left text-starlight";

  const frontContent = (
    <>
      {member.content.imageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={member.content.imageUrl}
          alt={imageAlt}
          width={member.content.imageWidth ?? 900}
          height={member.content.imageHeight ?? 1200}
          className="absolute inset-0 h-full w-full object-cover"
        />
      ) : (
        <span aria-hidden="true" className={styles.field} />
      )}
      <span aria-hidden="true" className={styles.scrim} />
      {!member.content.imageUrl ? (
        <span aria-hidden="true" className="relative z-10 font-display text-[clamp(4rem,18vw,8rem)] leading-none text-starlight/90">
          {initials(name)}
        </span>
      ) : null}
      <span className="relative z-10 mt-auto flex w-full items-end justify-between gap-3">
        <span className="min-w-0">
          {role ? <span className="eyebrow block">{role}</span> : null}
          {name ? (
            <span className={`block break-words font-display text-2xl uppercase leading-tight${role ? " mt-2" : ""}`}>
              {name}
            </span>
          ) : null}
        </span>
        {canFlip ? (
          <span
            aria-hidden="true"
            className="flex h-11 w-11 shrink-0 items-center justify-center text-starlight"
          >
            <svg
              aria-hidden="true"
              focusable="false"
              viewBox="0 0 24 24"
              className="h-6 w-6"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
            >
              <circle cx="12" cy="12" r="9" />
              <path d="M12 11v5" />
              <path d="M12 7.75v.5" />
            </svg>
          </span>
        ) : null}
      </span>
    </>
  );

  return (
    <article
      ref={revealRef}
      className={`${styles.reveal} ${revealed ? styles.revealed : ""} min-w-0`}
      style={wrapperStyle}
    >
      <div className={`${styles.card} ${isOpen ? styles.open : ""}`} style={cardStyle}>
        {canFlip ? (
          <div className={styles.faces}>
            <button
              type="button"
              className={`${styles.face} ${styles.front} ${frontClass} group focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember`}
              aria-expanded={isOpen}
              aria-controls={backId}
              aria-label={`Abrir presentación de ${name}`}
              inert={isOpen}
              aria-hidden={isOpen || undefined}
              onClick={onToggle}
            >
              {frontContent}
            </button>

            <section
              id={backId}
              className={`${styles.face} ${styles.back} flex flex-col rounded-sm border border-line bg-dust p-5 text-starlight`}
              aria-label={`Presentación de ${name}`}
              aria-hidden={!isOpen}
              inert={!isOpen}
            >
              {role ? <p className="eyebrow">{role}</p> : null}
              {name ? <h3 className={`text-2xl${role ? " mt-3" : ""}`}>{name}</h3> : null}
              {statement ? (
                <p className="mt-5 min-h-0 flex-1 overflow-y-auto break-words text-sm leading-relaxed text-muted [overflow-wrap:anywhere]">
                  {statement}
                </p>
              ) : (
                <div aria-hidden="true" className="flex-1" />
              )}
              <div className="mt-4 flex flex-wrap gap-x-5 gap-y-3 border-t border-line pt-4 text-sm">
                {websiteUrl ? <a className="link-underline" href={websiteUrl} target="_blank" rel="noreferrer">Sitio web</a> : null}
                {socialUrl ? <a className="link-underline" href={socialUrl} target="_blank" rel="noreferrer">Red social</a> : null}
                <button type="button" className="ml-auto text-ember underline underline-offset-4" onClick={onToggle}>Cerrar</button>
              </div>
            </section>
          </div>
        ) : (
          <div className={frontClass}>{frontContent}</div>
        )}
      </div>
    </article>
  );
}
