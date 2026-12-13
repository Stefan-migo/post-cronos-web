export interface Beam {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export function BeamLayer({ beam }: { beam: Beam }) {
  const dx = beam.x2 - beam.x1;
  const dy = beam.y2 - beam.y1;
  const length = Math.hypot(dx, dy) || 1;
  const ux = dx / length;
  const uy = dy / length;
  const px = -uy;
  const py = ux;

  const startHalfWidth = 16;
  const endHalfWidth = 3;

  const corners: ReadonlyArray<readonly [number, number]> = [
    [beam.x1 + px * startHalfWidth, beam.y1 + py * startHalfWidth],
    [beam.x2 + px * endHalfWidth, beam.y2 + py * endHalfWidth],
    [beam.x2 - px * endHalfWidth, beam.y2 - py * endHalfWidth],
    [beam.x1 - px * startHalfWidth, beam.y1 - py * startHalfWidth],
  ];
  const points = corners.map(([x, y]) => `${Math.round(x)},${Math.round(y)}`).join(" ");

  return (
    <svg
      className="pointer-events-none absolute inset-0 z-0 h-full w-full"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient
          id="pc-beam-gradient"
          gradientUnits="userSpaceOnUse"
          x1={beam.x1}
          y1={beam.y1}
          x2={beam.x2}
          y2={beam.y2}
        >
          <stop offset="0%" stopColor="#fdf3dd" stopOpacity="0.5" />
          <stop offset="45%" stopColor="#f0dcb2" stopOpacity="0.2" />
          <stop offset="100%" stopColor="#f0dcb2" stopOpacity="0.02" />
        </linearGradient>
        <radialGradient id="pc-beam-origin" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#fdf3dd" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#fdf3dd" stopOpacity="0" />
        </radialGradient>
      </defs>
      <g className="animate-beam" style={{ transformOrigin: `${beam.x1}px ${beam.y1}px` }}>
        <polygon points={points} fill="url(#pc-beam-gradient)" />
        <line
          x1={beam.x1}
          y1={beam.y1}
          x2={beam.x2}
          y2={beam.y2}
          stroke="#fdf3dd"
          strokeOpacity="0.4"
          strokeWidth="1.2"
        />
        <circle cx={beam.x1} cy={beam.y1} r="90" fill="url(#pc-beam-origin)" />
      </g>
    </svg>
  );
}
