#!/usr/bin/env node
/**
 * Converts reports and action items that were saved before the encryption.
 *
 *   npm run encrypt-content             status only, changes nothing
 *   npm run encrypt-content -- encrypt  adds the encrypted copy, keeps the plaintext
 *   npm run encrypt-content -- purge    removes the plaintext, only of rows whose
 *                                       encrypted copy opens to exactly the same text
 *
 * Safe to stop and run again at any point. Never prints any content.
 * Run it only after the new version of the app is live.
 * Needs NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY and
 * SUPABASE_JWT_SECRET (read from .env.local by the npm script).
 */
import { createClient } from "@supabase/supabase-js";
import { SignJWT } from "jose";
import { decryptText, encryptText, parseTeamKey } from "../src/lib/content-cipher.ts";

/** Every plaintext column and the column that replaces it. */
const TARGETS = [
  { table: "entries", plain: "content", enc: "content_enc" },
  { table: "action_items", plain: "title", enc: "title_enc" },
  { table: "action_items", plain: "source_content", enc: "source_content_enc" },
];
const PAGE = 200;

function required(name) {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is missing (set it in .env.local)`);
  return value;
}

const mode = process.argv[2] ?? "status";
if (!["status", "encrypt", "purge"].includes(mode)) {
  console.error(`Unknown command "${mode}". Use: status | encrypt | purge`);
  process.exit(2);
}

const secret = new TextEncoder().encode(required("SUPABASE_JWT_SECRET"));
const db = createClient(required("NEXT_PUBLIC_SUPABASE_URL"), required("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"), {
  accessToken: () =>
    new SignJWT({ role: "service_role" })
      .setProtectedHeader({ alg: "HS256", typ: "JWT" })
      .setIssuer("mirror")
      .setAudience("authenticated")
      .setIssuedAt()
      .setExpirationTime("60s")
      .sign(secret),
});

const keys = new Map();
async function teamKey(teamId) {
  if (!keys.has(teamId)) {
    const { data, error } = await db.rpc("get_team_key", { p_team_id: teamId });
    if (error) throw new Error(error.message);
    if (!data) throw new Error(`Team ${teamId} has no key`);
    keys.set(teamId, parseTeamKey(data));
  }
  return keys.get(teamId);
}

/** All rows that still hold plaintext, page by page (by id, so updates do not shift pages). */
async function* plaintextRows({ table, plain, enc }) {
  let after = "00000000-0000-0000-0000-000000000000";
  for (;;) {
    const { data, error } = await db
      .from(table)
      .select(`id, team_id, updated_at, plain:${plain}, enc:${enc}`)
      .not(plain, "is", null)
      .gt("id", after)
      .order("id")
      .limit(PAGE);
    if (error) throw new Error(error.message);
    yield* data;
    if (data.length < PAGE) return;
    after = data.at(-1).id;
  }
}

/** Whether the encrypted copy opens to exactly the plaintext of the row. */
function matches(key, row) {
  try {
    return decryptText(key, row.team_id, row.enc) === row.plain;
  } catch {
    return false;
  }
}

async function run(target) {
  const { table, plain, enc } = target;
  const count = { plaintext: 0, waiting: 0, changed: 0, skipped: 0, mismatch: 0 };

  for await (const row of plaintextRows(target)) {
    count.plaintext++;
    const key = await teamKey(row.team_id);

    if (row.enc === null) {
      count.waiting++;
      if (mode !== "encrypt") continue;
      const value = encryptText(key, row.team_id, row.plain);
      if (!matches(key, { ...row, enc: value })) throw new Error(`Round trip failed for ${table} ${row.id}`);
      // Only when nobody touched the row since it was read; otherwise the next run handles it.
      const { data, error } = await db
        .from(table)
        .update({ [enc]: value })
        .eq("id", row.id)
        .eq("updated_at", row.updated_at)
        .is(enc, null)
        .select("id");
      if (error) throw new Error(error.message);
      if (data.length) count.changed++;
      else count.skipped++;
      continue;
    }

    if (!matches(key, row)) {
      count.mismatch++;
      console.error(`  ! ${table}.${plain} ${row.id}: the encrypted copy does not match, plaintext kept`);
      continue;
    }
    if (mode !== "purge") continue;
    const { data, error } = await db
      .from(table)
      .update({ [plain]: null })
      .eq("id", row.id)
      .eq("updated_at", row.updated_at)
      .eq(enc, row.enc)
      .select("id");
    if (error) throw new Error(error.message);
    if (data.length) count.changed++;
    else count.skipped++;
  }

  const done = mode === "encrypt" ? `encrypted ${count.changed}` : mode === "purge" ? `plaintext removed ${count.changed}` : null;
  console.log(
    `${table}.${plain}: ` +
      [
        `with plaintext ${count.plaintext}`,
        `not encrypted yet ${count.waiting}`,
        `mismatch ${count.mismatch}`,
        done,
        count.skipped ? `changed meanwhile ${count.skipped} (run again)` : null,
      ]
        .filter(Boolean)
        .join(", "),
  );
  return count.mismatch + count.skipped + (mode === "purge" ? count.waiting : 0);
}

console.log(`${mode}:`);
let left = 0;
for (const target of TARGETS) left += await run(target);
if (left) {
  console.error(`${left} rows need attention (see above).`);
  process.exitCode = 1;
}
