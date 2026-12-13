/**
 * Verifica que la tabla de suscriptores exista, que NO sea pública y en qué
 * estado están las filas.
 *
 *   npm run db:verify
 *
 * Lee `.env.local` y nunca imprime credenciales.
 */
import { existsSync, readFileSync } from "node:fs";

const ENV_FILE = ".env.local";
const TABLE = "newsletter_subscribers";
const REQUEST_TIMEOUT_MS = 10_000;

function loadEnvFile(path) {
  if (!existsSync(path)) {
    console.error(`No encuentro ${path}.`);
    process.exit(1);
  }

  const env = {};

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

const env = loadEnvFile(ENV_FILE);
const baseUrl = env.SUPABASE_URL?.trim()?.replace(/\/+$/, "");
const secretKey = (env.SUPABASE_SECRET_KEY ?? env.SUPABASE_SERVICE_ROLE_KEY)?.trim();
const publishableKey = (env.SUPABASE_PUBLISHABLE_KEY ?? env.SUPABASE_ANON_KEY)?.trim();

if (!baseUrl) {
  console.error("Falta SUPABASE_URL en .env.local.");
  process.exit(1);
}

if (!secretKey) {
  console.error("Falta SUPABASE_SECRET_KEY (o SUPABASE_SERVICE_ROLE_KEY) en .env.local.");
  process.exit(1);
}

const headersFor = (apiKey) => ({
  apikey: apiKey,
  Authorization: `Bearer ${apiKey}`,
});

async function read(apiKey, { countOnly = false } = {}) {
  const response = await fetch(`${baseUrl}/rest/v1/${TABLE}?select=email`, {
    headers: {
      ...headersFor(apiKey),
      ...(countOnly ? { Prefer: "count=exact", Range: "0-0" } : {}),
    },
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });

  const body = await response.text();
  let rows = null;
  try {
    const parsed = JSON.parse(body);
    rows = Array.isArray(parsed) ? parsed.length : null;
  } catch {
    rows = null;
  }

  const contentRange = response.headers.get("content-range");
  const total = contentRange?.includes("/") ? contentRange.split("/")[1] : null;

  return { status: response.status, rows, total, raw: body.slice(0, 200) };
}

async function statusBreakdown() {
  const response = await fetch(`${baseUrl}/rest/v1/${TABLE}?select=status`, {
    headers: { ...headersFor(secretKey), Range: "0-999" },
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });

  if (response.status !== 200) return null;

  const rows = await response.json();
  const counts = new Map();
  for (const row of rows) {
    counts.set(row.status, (counts.get(row.status) ?? 0) + 1);
  }

  return [...counts.entries()].map(([status, total]) => `${status}: ${total}`).join(", ");
}

const failures = [];

console.log("1) Secret key: la tabla existe y responde");
const privileged = await read(secretKey, { countOnly: true });

if (privileged.status === 200) {
  console.log(`   OK — HTTP 200, filas totales: ${privileged.total ?? "desconocido"}`);
} else {
  console.log(`   FALLO — HTTP ${privileged.status}: ${privileged.raw}`);
  failures.push(
    privileged.status === 404
      ? "La tabla no existe todavía: falta aplicar la migración (npm run db:migrate)."
      : "La secret key no pudo leer la tabla.",
  );
}

if (publishableKey) {
  console.log("");
  console.log("2) Publishable key: la lista NO es pública");
  const anonymous = await read(publishableKey);
  const leaked = anonymous.status === 200 && (anonymous.rows ?? 0) > 0;

  if (leaked) {
    console.log(`   FALLA GRAVE — devolvió ${anonymous.rows} filas. RLS no está protegiendo la tabla.`);
    failures.push("La tabla es legible con la clave pública. Revisá RLS y los grants.");
  } else {
    console.log(`   OK — HTTP ${anonymous.status}, filas visibles: ${anonymous.rows ?? 0}`);
  }
} else {
  console.log("");
  console.log("2) Publishable key: no está en .env.local, se omite la prueba de exposición.");
}

if (privileged.status === 200) {
  console.log("");
  const breakdown = await statusBreakdown();
  console.log(`3) Estados: ${breakdown && breakdown.length > 0 ? breakdown : "sin filas"}`);
}

console.log("");

if (failures.length > 0) {
  for (const failure of failures) console.error(`FALLO: ${failure}`);
  process.exit(1);
}

console.log("Verificación completa: la tabla existe y sólo es accesible con la secret key.");
