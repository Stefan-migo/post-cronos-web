"use client";

import { useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import type { TeamDocument } from "@/content/types";
import { cardAspectRatio } from "./card-ratio";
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

  return (
    <article
      ref={revealRef}
      className={`${styles.reveal} ${revealed ? styles.revealed : ""} mb-5 break-inside-avoid`}
      style={wrapperStyle}
    >
      <div className={`${styles.card} ${open ? styles.open : ""}`} style={cardStyle}>
        <div className={styles.faces}>
          <button
            type="button"
            className={`${styles.face} ${styles.front} group relative flex h-full w-full flex-col justify-between overflow-hidden rounded-sm border border-line bg-night p-5 text-left text-starlight`}
            aria-expanded={open}
            aria-controls={backId}
            onClick={onToggle}
          >
            {member.content.imageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={member.content.imageUrl}
                alt={member.content.imageAlt ?? ""}
                width={member.content.imageWidth ?? 900}
                height={member.content.imageHeight ?? 1200}
                className="absolute inset-0 h-full w-full object-cover"
              />
            ) : (
              <span aria-hidden="true" className={styles.field} />
            )}
            {!member.content.imageUrl ? (
              <span aria-hidden="true" className="relative z-10 font-display text-[clamp(4rem,18vw,8rem)] leading-none text-starlight/90">
                {initials(member.content.name)}
              </span>
            ) : null}
            <span className="relative z-10 mt-auto block w-full bg-gradient-to-t from-void/95 via-void/65 to-transparent pt-16">
              <span className="eyebrow block">{member.content.role}</span>
              <span className="mt-2 block font-display text-2xl uppercase leading-tight">{member.content.name}</span>
              <span className="mt-4 block text-xs text-muted">{open ? "Ver presentación" : "Descubrir"}</span>
            </span>
          </button>

          <section
            id={backId}
            className={`${styles.face} ${styles.back} flex flex-col rounded-sm border border-line bg-dust p-5 text-starlight`}
            aria-label={`Presentación de ${member.content.name}`}
            aria-hidden={!open}
            inert={!open}
          >
            <p className="eyebrow">{member.content.role}</p>
            <h3 className="mt-3 text-2xl">{member.content.name}</h3>
            <p className="mt-5 min-h-0 flex-1 overflow-y-auto break-words text-sm leading-relaxed text-muted [overflow-wrap:anywhere]">
              {member.content.statement}
            </p>
            <div className="mt-4 flex flex-wrap gap-x-5 gap-y-3 border-t border-line pt-4 text-sm">
              {member.content.websiteUrl ? <a className="link-underline" href={member.content.websiteUrl} target="_blank" rel="noreferrer">Sitio web</a> : null}
              {member.content.socialUrl ? <a className="link-underline" href={member.content.socialUrl} target="_blank" rel="noreferrer">Red social</a> : null}
              <button type="button" className="ml-auto text-ember underline underline-offset-4" onClick={onToggle}>Cerrar</button>
            </div>
          </section>
        </div>
      </div>
    </article>
  );
}
