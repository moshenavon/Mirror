import "server-only";

import { createServiceClient } from "@/lib/supabase/server";
import { decryptText, encryptText, parseTeamKey } from "@/lib/content-cipher";

/** Shown in place of a text that cannot be decrypted, so one bad row does not take down the screen. */
export const UNREADABLE_TEXT = "⚠️ לא ניתן להציג את הטקסט הזה";

export type TeamCipher = {
  encrypt: (text: string) => string;
  /** The text of a row: the encrypted value, or the plaintext of a row that was not converted yet. */
  read: (encrypted: string | null | undefined, plain: string | null | undefined) => string | null;
};

/**
 * Team keys never change, so they stay in this server instance's memory for as
 * long as it runs. They are never sent to the browser.
 */
const keys = new Map<string, Buffer>();

function cipherFor(teamId: string, key: Buffer): TeamCipher {
  return {
    encrypt: (text) => encryptText(key, teamId, text),
    read: (encrypted, plain) => {
      if (!encrypted) return plain ?? null;
      try {
        return decryptText(key, teamId, encrypted);
      } catch (error) {
        console.error(`Decryption failed for team ${teamId}:`, error instanceof Error ? error.message : error);
        return UNREADABLE_TEXT;
      }
    },
  };
}

/**
 * Encrypts / decrypts the texts of one team. This does not check permissions:
 * the rows themselves are always read and written as the user, through RLS.
 */
export async function getTeamCipher(teamId: string): Promise<TeamCipher> {
  const id = teamId.toLowerCase();
  let key = keys.get(id);
  if (!key) {
    const db = await createServiceClient();
    const { data, error } = await db.rpc("get_team_key", { p_team_id: id });
    if (error) throw new Error(`Loading the team key failed: ${error.message}`);
    if (!data) throw new Error("The team has no encryption key");
    key = parseTeamKey(data);
    keys.set(id, key);
  }
  return cipherFor(id, key);
}

/** The cipher of the team behind an enabled public link, or null when the link is off. */
export async function getPublicLinkCipher(token: string): Promise<TeamCipher | null> {
  const db = await createServiceClient();
  const { data, error } = await db.rpc("get_public_link_key", { p_token: token });
  if (error) throw new Error(`Loading the team key failed: ${error.message}`);
  const row = data?.[0];
  return row ? cipherFor(row.team_id, parseTeamKey(row.key)) : null;
}

/** For Server Actions: `getTeamCipher(id).catch(logCipherError)` gives undefined, so the form can show an error. */
export function logCipherError(error: unknown): undefined {
  console.error(error instanceof Error ? error.message : error);
}
