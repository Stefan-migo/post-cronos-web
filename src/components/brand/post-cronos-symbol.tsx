/**
 * Post-Cronos symbol (isotype), from `public/brand/isotipo.svg`.
 *
 * The original file is an Illustrator export with a `<style>` block that would
 * collide if several copies were inlined, and it relies on a black default
 * fill. Here every path is stroked with `currentColor` and left unfilled, so
 * one component serves the faint background symbol, the header mark and
 * anything else that needs the mark.
 *
 * Source of truth: `docs/LOGOS-20261208T204744Z-1-001/LOGOS/ISOTIPO.svg`.
 */
const rings = [
  "M178.43,109.04c-.04,2.27.04,4.55.02,6.82-.08,7.22,1.32,14.51.37,21.87-1.33,10.34-6.29,19.38-12.15,27.78-17.33,24.86-42.8,43.98-73.68,47.48l-.86-.4c-.01-12.28-.84-24.58-1.08-36.87,7.91-.78,16.24-4.08,22.79-8.59,12.12-8.34,23.81-26.83,25.08-41.62.47-5.43-.96-11.01-.46-16.47h39.95Z",
  "M177.99,104.13h-39.08c1.18-23.11-6.5-47.54-27.09-60.02-6.34-3.84-13.34-6.1-20.58-7.51l.69-36c27.8,1.85,52.16,18.23,69.36,39.28,6.59,8.07,13,17.19,15.6,27.4,3.07,12.05,2.59,24.62,1.09,36.85Z",
  "M41.44,103.69H2.37c-.2-3.05.28-6.4-.02-9.41-.27-2.64-1.55-6.3-1.75-9.22C-1.69,51.55,36.87,14.86,66.56,4.86c3.19-1.07,19.35-5.53,21.45-4.07l1.24,35.5c-.37,1.06-5.64,1.43-6.99,1.8-26.06,7.22-41.13,31.25-41.3,57.48-.02,2.39.97,5.49.48,8.12Z",
  "M40.13,109.04c.96,4.07.1,8.34.47,12.47.61,6.71,3.57,15.98,6.39,22.13,8.04,17.54,22.52,29.08,41.68,32.49l-.69,35.78-1.05,1.08c-27.05-3.13-50.57-18.49-67.43-39.25-9.98-12.3-17.84-24.94-18.91-41.21-.52-7.91,2.71-15.54,1.78-23.49h37.76Z",
] as const;

const hourglass = [
  "103.55 136.24 76.76 136.24 90.16 109.04 103.55 136.24",
  "103.79 69.91 90.81 96.21 89.52 96.67 76.57 69.91 103.79 69.91",
] as const;

export function PostCronosSymbol({
  className,
  title,
  strokeWidth = 3,
}: {
  className?: string;
  title?: string;
  strokeWidth?: number;
}) {
  return (
    <svg
      viewBox="0 0 179.66 213.51"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeMiterlimit={10}
      role={title ? "img" : "presentation"}
      aria-hidden={title ? undefined : true}
      aria-label={title}
      focusable="false"
    >
      {title ? <title>{title}</title> : null}
      {rings.map((d) => (
        <path key={d.slice(0, 12)} d={d} />
      ))}
      {hourglass.map((points) => (
        <polygon key={points.slice(0, 12)} points={points} />
      ))}
    </svg>
  );
}
