/**
 * Aplica las migraciones versionadas de `supabase/migrations` contra la base
 * remota, leyendo la conexión desde `.env.local`.
 *
 *   npm run db:migrate
 *
 * Existe por dos razones: nadie tiene que pegar la connection string en una
 * terminal (queda en el historial) y el equipo puede repetirlo cuando cambie el
 * esquema. No imprime credenciales.
 */
import { existsSync, readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";

const ENV_FILE = ".env.local";

function loadEnvFile(path) {
  if (!existsSync(path)) {
    console.error(`No encuentro ${path}. Copiá env.example a .env.local y completá los valores.`);
    process.exit(1);
  }

  const env = { ...process.env };

  for (const raw of readFileSync(path, "utf8").split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    const separator = line.indexOf("=");
    if (separator < 1) continue;

    const key = line.slice(0, separator).trim();
    let value = line.slice(separator + 1).trim();
    const quoted =
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"));
    if (quoted) value = value.slice(1, -1);
    env[key] = value;
  }

  return env;
}

/** `postgresql://postgres.abcd:secreto@host:5432/postgres` → password oculta. */
function maskConnectionString(value) {
  return value.replace(/(:\/\/[^:/@]+:)[^@]*(@)/, "$1***$2");
}

const env = loadEnvFile(ENV_FILE);
const dbUrl = env.SUPABASE_DB_URL?.trim();

if (!dbUrl) {
  console.error(
    [
      "Falta SUPABASE_DB_URL en .env.local.",
      "",
      "De dónde sale: Supabase → Settings → Database → Connection string → Session pooler,",
      "con la password del proyecto. Tiene que estar percent-encoded.",
    ].join("\n"),
  );
  process.exit(1);
}

if (dbUrl.includes('"')) {
  console.error("SUPABASE_DB_URL contiene una comilla doble; percent-encodeá la password y reintentá.");
  process.exit(1);
}

console.log(`Aplicando migraciones contra ${maskConnectionString(dbUrl)}\n`);

const result = spawnSync(
  "npx",
  ["supabase", "db", "push", "--db-url", `"${dbUrl}"`, "--include-all", "--yes"],
  { stdio: "inherit", shell: true, env },
);

process.exit(result.status ?? 1);
