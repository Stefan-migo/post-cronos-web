import { readFileSync } from "node:fs";
import path from "node:path";

export const dynamic = "force-static";

/**
 * Next only recognizes `favicon.ico` at the root of `app/`. The binary stays at
 * `(site)/favicon.ico`; this route handler keeps `/favicon.ico` serving it
 * without a top-level `src/app/favicon.ico`.
 */
export function GET() {
  const favicon = readFileSync(
    path.join(process.cwd(), "src", "app", "(site)", "favicon.ico"),
  );

  return new Response(new Uint8Array(favicon), {
    headers: {
      "content-type": "image/x-icon",
      "cache-control": "public, max-age=0, must-revalidate",
    },
  });
}
