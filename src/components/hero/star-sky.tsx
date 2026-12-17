"use client";

import { useEffect, useRef } from "react";

/**
 * The hero's star sky: the nebula photograph from `public/hero/cielo.html` plus
 * a canvas that reads the photograph's own pixels, finds its brightest points
 * and pulses a soft cross-glow on each of them.
 *
 * Ported from that file with three deliberate changes:
 * - Star detection runs on a downscaled copy with smoothing off, so the bright
 *   peaks survive while the scan stays ~20x cheaper than walking every pixel.
 * - Stars are stored in normalized image coordinates and reprojected with the
 *   same `cover` maths the background uses, so a glow always lands on its star
 *   at any viewport instead of drifting off the crop.
 * - Nothing animates under `prefers-reduced-motion` or in a hidden tab, and
 *   nothing is drawn at all before the photograph decodes: the CSS background
 *   is already a complete picture on its own.
 */
const DETECTION_MAX_SIDE = 480;
const STAR_THRESHOLD = 112;
const NEIGHBOUR_RADIUS = 2;
const PULSE_COUNT = 92;
/** ~30fps. The pulses take over a second each, so 60fps buys nothing. */
const FRAME_INTERVAL = 32;
const MAX_DPR = 1.5;
const BACKGROUND_SRC = "/hero/cielo-1600.jpg";

type Star = { x: number; y: number; brightness: number };

type Pulse = {
  star: Star;
  duration: number;
  start: number;
  /** Radius in natural image pixels, as in the source file. */
  radius: number;
  power: number;
};

function detectStars(image: HTMLImageElement): Star[] {
  const naturalWidth = image.naturalWidth;
  const naturalHeight = image.naturalHeight;
  if (!naturalWidth || !naturalHeight) return [];

  const factor = Math.min(1, DETECTION_MAX_SIDE / Math.max(naturalWidth, naturalHeight));
  const width = Math.max(1, Math.round(naturalWidth * factor));
  const height = Math.max(1, Math.round(naturalHeight * factor));

  const sampler = document.createElement("canvas");
  sampler.width = width;
  sampler.height = height;
  const context = sampler.getContext("2d", { willReadFrequently: true });
  if (!context) return [];
  // Nearest-neighbour keeps each star's peak brightness intact; a smoothing
  // filter would average it away and the threshold would lose faint stars.
  context.imageSmoothingEnabled = false;
  context.drawImage(image, 0, 0, width, height);

  const { data } = context.getImageData(0, 0, width, height);
  const stars: Star[] = [];

  for (let y = NEIGHBOUR_RADIUS; y < height - NEIGHBOUR_RADIUS; y++) {
    for (let x = NEIGHBOUR_RADIUS; x < width - NEIGHBOUR_RADIUS; x++) {
      const index = y * width + x;
      const value = data[index * 4 + 1] ?? 0;
      if (value < STAR_THRESHOLD) continue;

      let isPeak = true;
      for (let dy = -NEIGHBOUR_RADIUS; dy <= NEIGHBOUR_RADIUS && isPeak; dy++) {
        for (let dx = -NEIGHBOUR_RADIUS; dx <= NEIGHBOUR_RADIUS; dx++) {
          const neighbour = (y + dy) * width + (x + dx);
          const other = data[neighbour * 4 + 1] ?? 0;
          // Strictly greater wins; on a plateau the first pixel of the run wins.
          if (other > value || (neighbour < index && other === value)) {
            isPeak = false;
            break;
          }
        }
      }

      if (isPeak) {
        stars.push({ x: (x + 0.5) / width, y: (y + 0.5) / height, brightness: value });
      }
    }
  }

  return stars;
}

function createPulse(stars: Star[], now: number, initial = false): Pulse {
  const star = stars[Math.floor(Math.random() * stars.length)]!;
  const duration = 1050 + Math.random() * 2200;
  return {
    star,
    duration,
    start: now + (initial ? -Math.random() * duration : Math.random() * 1300),
    radius: 5 + Math.random() * 6 + 7 * (star.brightness / 255) ** 4,
    power: 0.45 + Math.random() * 0.55,
  };
}

export function StarSky({ className = "", src = BACKGROUND_SRC }: { className?: string; src?: string }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const context = canvas.getContext("2d");
    if (!context) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const image = new Image();
    image.src = src;

    let stars: Star[] = [];
    let pulses: Pulse[] = [];
    let frame = 0;
    let disposed = false;
    let time = 0;
    let lastFrame = 0;

    // Cover mapping, recomputed on resize: same maths as `background-size: cover`.
    let viewWidth = 0;
    let viewHeight = 0;
    let drawnWidth = 0;
    let drawnHeight = 0;
    let offsetX = 0;
    let offsetY = 0;

    const glow = context.createRadialGradient(0, 0, 0, 0, 0, 1);
    for (const [stop, colour] of [
      [0, "#fff"],
      [0.075, "#dafaffed"],
      [0.17, "#96ddff85"],
      [0.42, "#68caff31"],
      [1, "#469fff00"],
    ] as const) {
      glow.addColorStop(stop, colour);
    }

    function resize() {
      const rect = canvas!.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;

      const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
      viewWidth = rect.width;
      viewHeight = rect.height;

      const pixelWidth = Math.max(1, Math.round(viewWidth * dpr));
      const pixelHeight = Math.max(1, Math.round(viewHeight * dpr));
      if (canvas!.width !== pixelWidth) canvas!.width = pixelWidth;
      if (canvas!.height !== pixelHeight) canvas!.height = pixelHeight;

      // Work in CSS pixels; the transform carries the device ratio.
      context!.setTransform(dpr, 0, 0, dpr, 0, 0);

      const scale =
        image.naturalWidth && image.naturalHeight
          ? Math.max(viewWidth / image.naturalWidth, viewHeight / image.naturalHeight)
          : 1;
      drawnWidth = image.naturalWidth * scale;
      drawnHeight = image.naturalHeight * scale;
      offsetX = (viewWidth - drawnWidth) / 2;
      offsetY = (viewHeight - drawnHeight) / 2;
    }

    function clear() {
      context!.clearRect(0, 0, viewWidth, viewHeight);
    }

    function draw(now: number) {
      if (now - lastFrame >= FRAME_INTERVAL || !lastFrame) {
        time += Math.min(65, now - lastFrame);
        lastFrame = now;

        clear();
        for (let index = 0; index < pulses.length; index++) {
          const pulse = pulses[index]!;
          const phase = (time - pulse.start) / pulse.duration;

          if (phase >= 1) {
            pulses[index] = createPulse(stars, time);
            continue;
          }
          if (phase < 0) continue;

          const strength = Math.sin(Math.PI * phase) ** 4;
          if (strength < 0.001) continue;

          // The source measures glow radius in natural pixels, so it scales
          // with the background instead of with the viewport.
          const radiusPixels = pulse.radius * (drawnWidth / (image.naturalWidth || 1));
          const radius = radiusPixels * (0.6 + 0.4 * strength);

          context!.save();
          context!.translate(
            offsetX + pulse.star.x * drawnWidth,
            offsetY + pulse.star.y * drawnHeight,
          );
          context!.scale(radius, radius);
          context!.fillStyle = glow;
          context!.globalAlpha = strength * pulse.power;
          context!.fillRect(-1, -1, 2, 2);

          if (pulse.star.brightness > 190) {
            context!.globalAlpha = strength * strength * pulse.power * 0.65;
            context!.save();
            context!.scale(1, 0.095);
            context!.fillRect(-1, -1, 2, 2);
            context!.restore();
            context!.save();
            context!.scale(0.095, 1);
            context!.fillRect(-1, -1, 2, 2);
            context!.restore();
          }

          context!.restore();
        }
      }

      frame = requestAnimationFrame(draw);
    }

    function stop() {
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
    }

    function play() {
      stop();
      if (disposed || reducedMotion.matches || document.hidden || pulses.length === 0) return;
      lastFrame = 0;
      frame = requestAnimationFrame(draw);
    }

    function onResize() {
      resize();
      clear();
      if (!frame && !reducedMotion.matches && !document.hidden) play();
    }

    function onVisibilityChange() {
      if (document.hidden) stop();
      else play();
    }

    function onMotionPreferenceChange() {
      if (reducedMotion.matches) {
        stop();
        clear();
      } else {
        play();
      }
    }

    resize();
    window.addEventListener("resize", onResize);
    document.addEventListener("visibilitychange", onVisibilityChange);
    reducedMotion.addEventListener("change", onMotionPreferenceChange);

    async function start() {
      try {
        await image.decode();
      } catch {
        return; // The CSS background already shows the photograph.
      }
      if (disposed) return;
      try {
        stars = detectStars(image);
      } catch {
        // A cross-origin editorial image taints the canvas; the CSS background
        // still shows the photograph, so no pulses are drawn instead of
        // surfacing an unhandled error.
        return;
      }
      if (stars.length === 0) return;
      pulses = Array.from({ length: PULSE_COUNT }, () => createPulse(stars, 0, true));
      resize();
      play();
    }
    void start();

    return () => {
      disposed = true;
      stop();
      window.removeEventListener("resize", onResize);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      reducedMotion.removeEventListener("change", onMotionPreferenceChange);
    };
  }, [src]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 h-full w-full ${className}`}
      style={{ mixBlendMode: "screen" }}
    />
  );
}
