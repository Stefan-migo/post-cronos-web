/**
 * Runner mínimo de `npm run seed:sanity`.
 *
 * Empaqueta `scripts/seed-sanity.ts` con esbuild usando el tsconfig del repo
 * (para que resuelvan los alias `@/`), ejecuta el bundle en un directorio
 * temporal del sistema y lo borra al terminar. No imprime credenciales.
 *
 * El bundle corre con `--env-file` sobre los `.env` que existan en la raíz
 * (`.env` y después `.env.local`, que gana si repite una clave), así que
 * `NEXT_PUBLIC_SANITY_*` y `SANITY_API_WRITE_TOKEN` se toman de `.env.local`
 * sin exportarlos a mano. Las variables ya presentes en el entorno mandan.
 */
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const entry = path.join(root, "scripts", "seed-sanity.ts");
const scratch = mkdtempSync(path.join(tmpdir(), "post-cronos-seed-"));

try {
  const outfile = path.join(scratch, "seed-sanity.mjs");
  await build({
    absWorkingDir: root,
    entryPoints: [entry],
    tsconfig: path.join(root, "tsconfig.json"),
    bundle: true,
    platform: "node",
    format: "esm",
    target: "node20",
    outfile,
    logLevel: "silent",
    // Dependencias CJS (undici dentro de @sanity/client) usan `require` de
    // builtins; en ESM el shim de esbuild necesita un require real.
    banner: {
      js: 'import { createRequire as __seedCreateRequire } from "node:module"; const require = __seedCreateRequire(import.meta.url);',
    },
  });

  // Node no lee `.env.local` por su cuenta: se lo pasamos al hijo. Los archivos
  // van en orden de menor a mayor prioridad; el entorno del shell manda sobre los dos.
  const envFiles = [".env", ".env.local"]
    .filter((file) => existsSync(path.join(root, file)))
    .map((file) => `--env-file=${file}`);

  const result = spawnSync(process.execPath, [...envFiles, outfile], {
    cwd: root,
    stdio: "inherit",
    env: process.env,
  });

  if (result.error) {
    console.error(`[seed] No se pudo ejecutar el seed: ${result.error.message}`);
    process.exitCode = 1;
  } else {
    process.exitCode = result.status ?? 1;
  }
} catch (error) {
  console.error(
    `[seed] No se pudo preparar el seed: ${error instanceof Error ? error.message : String(error)}`,
  );
  process.exitCode = 1;
} finally {
  rmSync(scratch, { recursive: true, force: true });
}
