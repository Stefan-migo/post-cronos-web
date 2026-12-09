/**
 * Star field, drawn instead of photographed.
 *
 * The only star-field image in the repository is a stock JPEG whose licence is
 * unverified (`docs/DECISIONS.md`), and it is portrait-only. A deterministic SVG
 * renders on the server, ships as markup rather than bytes, stays crisp at any
 * size, and leaks into no licence question.
 *
 * Determinism matters: a seeded generator keeps server and client output
 * identical, so there is no hydration mismatch. Only a subset twinkles — the
 * rest are static — to keep the animation cost low on phones.
 */

function mulberry32(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface Star {
  cx: number;
  cy: number;
  r: number;
  opacity: number;
  twinkles: boolean;
  delay: number;
  duration: number;
}

function buildStars(count: number, seed: number, animatedRatio: number): Star[] {
  const random = mulberry32(seed);
  const stars: Star[] = [];

  for (let index = 0; index < count; index += 1) {
    const r = 0.35 + random() ** 2.4 * 1.5;
    stars.push({
      cx: Number((random() * 1000).toFixed(2)),
      cy: Number((random() * 620).toFixed(2)),
      r: Number(r.toFixed(2)),
      opacity: Number((0.22 + random() * 0.68).toFixed(2)),
      twinkles: random() < animatedRatio,
      delay: Number((random() * 9).toFixed(2)),
      duration: Number((5 + random() * 7).toFixed(2)),
    });
  }

  return stars;
}

const farStars = buildStars(190, 20_260_411, 0.14);
const nearStars = buildStars(70, 19_820_701, 0.28);

export function StarField({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 1000 620"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      focusable="false"
    >
      <g className="animate-drift-slow" style={{ transformOrigin: "50% 50%" }}>
        {farStars.map((star, index) => (
          <circle
            key={`far-${index}`}
            cx={star.cx}
            cy={star.cy}
            r={star.r}
            fill="#f3f5fa"
            opacity={star.twinkles ? undefined : star.opacity}
            className={star.twinkles ? "animate-twinkle" : undefined}
            style={
              star.twinkles
                ? {
                    ["--pc-star-min" as string]: Math.max(0.1, star.opacity * 0.35).toFixed(2),
                    ["--pc-star-max" as string]: star.opacity.toFixed(2),
                    ["--pc-twinkle-delay" as string]: `${star.delay}s`,
                    ["--pc-twinkle-duration" as string]: `${star.duration}s`,
                  }
                : undefined
            }
          />
        ))}
      </g>
      <g className="animate-drift-slower" style={{ transformOrigin: "50% 50%" }}>
        {nearStars.map((star, index) => (
          <circle
            key={`near-${index}`}
            cx={star.cx}
            cy={star.cy}
            r={star.r + 0.5}
            fill={star.r > 1.4 ? "#fdf3dd" : "#f3f5fa"}
            opacity={star.twinkles ? undefined : star.opacity}
            className={star.twinkles ? "animate-twinkle" : undefined}
            style={
              star.twinkles
                ? {
                    ["--pc-star-min" as string]: Math.max(0.12, star.opacity * 0.3).toFixed(2),
                    ["--pc-star-max" as string]: star.opacity.toFixed(2),
                    ["--pc-twinkle-delay" as string]: `${star.delay}s`,
                    ["--pc-twinkle-duration" as string]: `${star.duration}s`,
                  }
                : undefined
            }
          />
        ))}
      </g>
    </svg>
  );
}
