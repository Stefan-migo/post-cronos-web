import { createHmac, timingSafeEqual } from "node:crypto";

export type TokenPurpose = "confirm" | "unsubscribe";

const PURPOSE_CODE: Record<TokenPurpose, string> = {
  confirm: "c",
  unsubscribe: "u",
};

const CODE_PURPOSE: Record<string, TokenPurpose> = {
  c: "confirm",
  u: "unsubscribe",
};

export const CONFIRM_TOKEN_TTL_SECONDS = 7 * 24 * 60 * 60;
export const UNSUBSCRIBE_TOKEN_TTL_SECONDS = 90 * 24 * 60 * 60;

interface TokenPayload {
  /** normalized email */
  e: string;
  /** purpose code */
  p: string;
  /** expiry, epoch seconds */
  x: number;
}

function toBase64Url(value: Buffer | string): string {
  return Buffer.from(value)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

function fromBase64Url(value: string): Buffer {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = normalized.padEnd(normalized.length + ((4 - (normalized.length % 4)) % 4), "=");
  return Buffer.from(padded, "base64");
}

function sign(payload: string, secret: string): string {
  return toBase64Url(createHmac("sha256", secret).update(payload).digest());
}

export function signToken(
  email: string,
  purpose: TokenPurpose,
  secret: string,
  now: Date = new Date(),
): string {
  const ttl = purpose === "confirm" ? CONFIRM_TOKEN_TTL_SECONDS : UNSUBSCRIBE_TOKEN_TTL_SECONDS;
  const payload: TokenPayload = {
    e: email.trim().toLowerCase(),
    p: PURPOSE_CODE[purpose],
    x: Math.floor(now.getTime() / 1000) + ttl,
  };
  const encoded = toBase64Url(JSON.stringify(payload));
  return `${encoded}.${sign(encoded, secret)}`;
}

export type TokenVerification =
  | { ok: true; email: string; purpose: TokenPurpose }
  | { ok: false; reason: "malformed" | "bad_signature" | "expired" };

/**
 * Stateless HMAC tokens. They are revocable only by rotating the secret, which
 * is acceptable for confirmation and unsubscribe links: neither grants access to
 * anything but that one address' subscription state.
 */
export function verifyToken(
  token: string,
  secret: string,
  now: Date = new Date(),
): TokenVerification {
  const parts = token.split(".");
  if (parts.length !== 2) return { ok: false, reason: "malformed" };

  const [encoded, signature] = parts;
  if (!encoded || !signature) return { ok: false, reason: "malformed" };

  const expected = sign(encoded, secret);
  const expectedBuffer = Buffer.from(expected);
  const actualBuffer = Buffer.from(signature);
  if (
    expectedBuffer.length !== actualBuffer.length ||
    !timingSafeEqual(expectedBuffer, actualBuffer)
  ) {
    return { ok: false, reason: "bad_signature" };
  }

  let payload: TokenPayload;
  try {
    payload = JSON.parse(fromBase64Url(encoded).toString("utf8")) as TokenPayload;
  } catch {
    return { ok: false, reason: "malformed" };
  }

  if (typeof payload.e !== "string" || typeof payload.p !== "string" || typeof payload.x !== "number") {
    return { ok: false, reason: "malformed" };
  }

  const purpose = CODE_PURPOSE[payload.p];
  if (!purpose) return { ok: false, reason: "malformed" };

  if (payload.x * 1000 < now.getTime()) return { ok: false, reason: "expired" };

  return { ok: true, email: payload.e, purpose };
}
