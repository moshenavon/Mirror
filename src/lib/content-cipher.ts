import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

/**
 * AES-256-GCM for the text of reports and action items. Stored form:
 * `v1.` + base64url(iv | auth tag | ciphertext). The team id is authenticated
 * with the text, so a value copied to another team does not open there.
 *
 * Kept free of app imports: scripts/encrypt-content.mjs uses this file as is.
 */
const PREFIX = "v1.";
const IV_BYTES = 12;
const TAG_BYTES = 16;

/** Decodes a team key as stored in the database (base64, 256 bit). */
export function parseTeamKey(encoded: string): Buffer {
  const key = Buffer.from(encoded, "base64");
  if (key.length !== 32) throw new Error("Team key must be 256 bits");
  return key;
}

export function encryptText(key: Buffer, teamId: string, text: string): string {
  const iv = randomBytes(IV_BYTES);
  const cipher = createCipheriv("aes-256-gcm", key, iv, { authTagLength: TAG_BYTES });
  cipher.setAAD(Buffer.from(teamId.toLowerCase()));
  const body = Buffer.concat([cipher.update(text, "utf8"), cipher.final()]);
  return PREFIX + Buffer.concat([iv, cipher.getAuthTag(), body]).toString("base64url");
}

/** Throws when the value is malformed, was changed, or belongs to another key or team. */
export function decryptText(key: Buffer, teamId: string, value: string): string {
  if (!value.startsWith(PREFIX)) throw new Error("Unknown encrypted text format");
  const data = Buffer.from(value.slice(PREFIX.length), "base64url");
  if (data.length < IV_BYTES + TAG_BYTES) throw new Error("Encrypted text is too short");
  const decipher = createDecipheriv("aes-256-gcm", key, data.subarray(0, IV_BYTES), { authTagLength: TAG_BYTES });
  decipher.setAAD(Buffer.from(teamId.toLowerCase()));
  decipher.setAuthTag(data.subarray(IV_BYTES, IV_BYTES + TAG_BYTES));
  return Buffer.concat([decipher.update(data.subarray(IV_BYTES + TAG_BYTES)), decipher.final()]).toString("utf8");
}
