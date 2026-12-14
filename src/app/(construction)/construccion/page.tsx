import type { CSSProperties } from "react";
import { HeroScene } from "@/components/hero/hero-scene";

const CONSTRUCTION_TEXT = "Página en construcción";

/**
 * The only page the production domain serves until launch. It reuses the
 * landing hero untouched and adds a single line of copy: no CMS read, no
 * header, no footer, nothing that can fail.
 *
 * `--site-header-height` is zeroed because this root has no header: the hero
 * then fills the whole viewport instead of leaving a band at the bottom.
 */
export default function ConstructionPage() {
  return (
    <div className="relative" style={{ "--site-header-height": "0px" } as CSSProperties}>
      <HeroScene tagline={CONSTRUCTION_TEXT} />
      <p className="pointer-events-none absolute inset-x-0 top-[44%] z-20 px-6 text-center text-[clamp(0.95rem,2.4vw,1.35rem)] font-medium uppercase tracking-[0.3em] text-starlight/90">
        {CONSTRUCTION_TEXT}
      </p>
    </div>
  );
}
