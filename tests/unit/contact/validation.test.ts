import { describe, expect, it } from "vitest";
import { detectAbuse, validateContactSubmission } from "@/lib/contact/validation";

const valid = { name: "Ada Lovelace", email: "ada@example.com", topic: "prensa", message: "Quisiera conversar sobre el proyecto.", privacy: true };

describe("contact validation", () => {
  it.each(["name", "email", "topic", "message", "privacy"])("rejects missing/invalid required %s with Spanish feedback", (field) => {
    const result = validateContactSubmission({ ...valid, [field]: field === "privacy" ? false : "" });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors[field]).toMatch(/(ingresá|elegí|mensaje|aceptar)/i);
  });
  it("accepts only the exact topic enum", () => {
    expect(validateContactSubmission({ ...valid, topic: "Prensa" }).ok).toBe(false);
    expect(validateContactSubmission({ ...valid, topic: "prensa" }).ok).toBe(true);
  });
  it("enforces the 20-character minimum after trimming", () => {
    expect(validateContactSubmission({ ...valid, message: "   corto            " }).ok).toBe(false);
  });
  it("requires privacy to be exactly true", () => {
    for (const privacy of [false, "true", 1, undefined]) expect(validateContactSubmission({ ...valid, privacy }).ok).toBe(false);
  });
  it("detects honeypot and submissions under two seconds", () => {
    expect(detectAbuse({ ...valid, website: "bot" }, 5000)).toEqual({ suspicious: true, reason: "honeypot" });
    expect(detectAbuse({ ...valid, startedAt: 4000 }, 5999)).toEqual({ suspicious: true, reason: "too_fast" });
    expect(detectAbuse({ ...valid, startedAt: 3000 }, 5000).suspicious).toBe(false);
  });
});
