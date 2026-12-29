// @vitest-environment node
import { randomBytes } from "node:crypto";
import { describe, expect, it } from "vitest";
import { decryptText, encryptText, parseTeamKey } from "./content-cipher";
import { LIMITS } from "./validation";

const TEAM = "0b7c3f0e-6a55-4c39-9d2c-0c9d4b1f2a11";
const key = randomBytes(32);

describe("content cipher", () => {
  it.each(["שלום @דנה, היה ספרינט מעולה 🎉", "a", "line 1\nline 2\t\"quoted\"", ""])("round-trips %j", (text) => {
    const value = encryptText(key, TEAM, text);
    expect(value).toMatch(/^v1\.[A-Za-z0-9_-]+$/);
    expect(decryptText(key, TEAM, value)).toBe(text);
  });

  it("gives a different value every time, even for the same text", () => {
    expect(encryptText(key, TEAM, "same")).not.toBe(encryptText(key, TEAM, "same"));
  });

  it("does not open with another team's key, or as another team", () => {
    const value = encryptText(key, TEAM, "secret");
    expect(() => decryptText(randomBytes(32), TEAM, value)).toThrow();
    expect(() => decryptText(key, "11111111-1111-4111-8111-111111111111", value)).toThrow();
    expect(decryptText(key, TEAM.toUpperCase(), value)).toBe("secret");
  });

  it("detects a changed value and unknown formats", () => {
    const value = encryptText(key, TEAM, "secret");
    const bytes = Buffer.from(value.slice(3), "base64url");
    bytes[bytes.length - 1] ^= 1;
    expect(() => decryptText(key, TEAM, `v1.${bytes.toString("base64url")}`)).toThrow();
    expect(() => decryptText(key, TEAM, "v1.abc")).toThrow(/too short/);
    expect(() => decryptText(key, TEAM, "secret")).toThrow(/format/);
  });

  it("keeps the longest report within the database limit", () => {
    // 3 UTF-8 bytes per character is the worst case for JavaScript's string length
    expect(encryptText(key, TEAM, "€".repeat(LIMITS.entryContent)).length).toBeLessThanOrEqual(12000);
  });

  it("accepts only 256-bit keys", () => {
    expect(parseTeamKey(key.toString("base64"))).toEqual(key);
    expect(() => parseTeamKey(randomBytes(16).toString("base64"))).toThrow(/256/);
  });
});
