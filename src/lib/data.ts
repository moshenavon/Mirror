import "server-only";

import { cache } from "react";
import { cacheLife, cacheTag } from "next/cache";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { SESSION_COOKIE, verifySessionToken, type SessionUser } from "@/lib/auth/session";
import { createClient, createClientForUser } from "@/lib/supabase/server";
import { cacheTags } from "@/lib/cache-tags";
import type { RpcReturn, Tables } from "@/lib/supabase/database.types";
import { teamPermissions, type TeamPermissions } from "@/lib/permissions";
import { sortByPosition } from "@/lib/fields";
import type { ActionItem } from "@/lib/action-items";
import { buildMentionables, type Mentionable } from "@/lib/mentions";
import { getTeamCipher } from "@/lib/team-cipher";

export type CurrentUser = SessionUser;

/** The signed-in user (verified session cookie), or null. Deduped per request. */
export const getOptionalUser = cache(async (): Promise<CurrentUser | null> => {
  return verifySessionToken((await cookies()).get(SESSION_COOKIE)?.value);
});

/** The signed-in user; redirects to /login when missing. */
export async function getCurrentUser(): Promise<CurrentUser> {
  const user = await getOptionalUser();
  if (!user) redirect("/login");
  return user;
}

export type MyTeam = RpcReturn<"my_teams">[number];

/**
 * Server cache for the data every team screen needs (team list + fields).
 * Entries are per user, so RLS still decides what is in them. After
 * `revalidate` seconds the cached value is served while a fresh one is
 * fetched in the background; Server Actions expire the tags on writes.
 */
const TEAM_DATA_LIFE = { stale: 60, revalidate: 60, expire: 60 * 60 * 24 };

type CacheUser = { id: string; email: string };

async function fetchMyTeams(user: CacheUser): Promise<MyTeam[]> {
  "use cache: remote";
  cacheLife(TEAM_DATA_LIFE);
  const supabase = await createClientForUser(user);
  const { data, error } = await supabase.rpc("my_teams");
  if (error) throw new Error(error.message);
  const teams = data ?? [];
  cacheTag(cacheTags.teamsOf(user.email), ...teams.map((t) => cacheTags.team(t.id)));
  return teams;
}

export const getMyTeams = cache(async (): Promise<MyTeam[]> => {
  const user = await getCurrentUser();
  return fetchMyTeams({ id: user.id, email: user.email });
});

export type TeamContext = {
  team: MyTeam;
  permissions: TeamPermissions;
  user: CurrentUser;
};

/** Team + the caller's permissions. 404 when the caller is not a member. */
export const getTeamContext = cache(async (teamId: string): Promise<TeamContext> => {
  const user = await getCurrentUser();
  const teams = await getMyTeams();
  const team = teams.find((t) => t.id === teamId);
  if (!team) notFound();
  return { team, user, permissions: teamPermissions(team.role, team.insights_visibility) };
});

export type Field = Tables<"team_fields">;

async function fetchFields(user: CacheUser, teamId: string): Promise<Field[]> {
  "use cache: remote";
  cacheLife(TEAM_DATA_LIFE);
  cacheTag(cacheTags.fields(teamId), cacheTags.teamsOf(user.email));
  const supabase = await createClientForUser(user);
  const { data, error } = await supabase
    .from("team_fields")
    .select("*")
    .eq("team_id", teamId)
    .order("position")
    .order("created_at");
  if (error) throw new Error(error.message);
  return sortByPosition(data ?? []);
}

export const getFields = cache(async (teamId: string, activeOnly = false): Promise<Field[]> => {
  const user = await getCurrentUser();
  const fields = await fetchFields({ id: user.id, email: user.email }, teamId);
  return activeOnly ? fields.filter((f) => f.is_active) : fields;
});

/** An entry with its text decrypted. */
export type Entry = Omit<Tables<"entries">, "content" | "content_enc"> & { content: string };

/** Replaces the stored text of rows the user was allowed to read with the readable one. */
async function decryptContent<T extends { content: string | null; content_enc: string | null }>(
  teamId: string,
  rows: T[],
): Promise<(Omit<T, "content" | "content_enc"> & { content: string })[]> {
  if (!rows.length) return [];
  const cipher = await getTeamCipher(teamId);
  return rows.map(({ content, content_enc, ...row }) => ({ ...row, content: cipher.read(content_enc, content) ?? "" }));
}

export async function getMyEntries(teamId: string): Promise<Entry[]> {
  const user = await getCurrentUser();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("entries")
    .select("*")
    .eq("team_id", teamId)
    .eq("author_id", user.id)
    .order("created_at", { ascending: false })
    .limit(500);
  if (error) throw new Error(error.message);
  return decryptContent(teamId, data ?? []);
}

export type Member = Tables<"team_members"> & {
  profile: Pick<Tables<"profiles">, "full_name" | "avatar_url"> | null;
};

type Db = Awaited<ReturnType<typeof createClient>>;

async function loadMembers(supabase: Db, teamId: string): Promise<Member[]> {
  const { data: members, error } = await supabase
    .from("team_members")
    .select("*")
    .eq("team_id", teamId)
    .order("role")
    .order("email");
  if (error) throw new Error(error.message);
  const emails = (members ?? []).map((m) => m.email);
  const profiles = new Map<string, Pick<Tables<"profiles">, "full_name" | "avatar_url">>();
  if (emails.length) {
    const { data } = await supabase.from("profiles").select("email, full_name, avatar_url").in("email", emails);
    for (const p of data ?? []) profiles.set(p.email, { full_name: p.full_name, avatar_url: p.avatar_url });
  }
  return (members ?? []).map((m) => ({ ...m, profile: profiles.get(m.email) ?? null }));
}

export async function getMembers(teamId: string): Promise<Member[]> {
  return loadMembers(await createClient(), teamId);
}

async function fetchMentionables(user: CacheUser, teamId: string): Promise<Mentionable[]> {
  "use cache: remote";
  cacheLife(TEAM_DATA_LIFE);
  cacheTag(cacheTags.members(teamId), cacheTags.teamsOf(user.email));
  const members = await loadMembers(await createClientForUser(user), teamId);
  return buildMentionables(
    members.map((m) => ({ email: m.email, name: m.profile?.full_name ?? null, avatarUrl: m.profile?.avatar_url ?? null })),
  );
}

/**
 * The team's members as they can be tagged with "@" (report and action item fields).
 * Cached on the server like the fields: team members read this through RLS, and the
 * member actions expire the tag when someone is added or removed.
 */
export const getMentionables = cache(async (teamId: string): Promise<Mentionable[]> => {
  const user = await getCurrentUser();
  return fetchMentionables({ id: user.id, email: user.email }, teamId);
});

export type InsightRow = Omit<RpcReturn<"get_insights">[number], "content" | "content_enc"> & { content: string };

export async function getInsights(teamId: string, fromIso: string, toIso: string): Promise<InsightRow[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_insights", { p_team_id: teamId, p_from: fromIso, p_to: toIso });
  if (error) {
    if (error.code === "42501") notFound();
    throw new Error(error.message);
  }
  return decryptContent(teamId, data ?? []);
}

export type AchievementRow = RpcReturn<"get_achievements">[number];

/** Entry count of every team member (anonymous entries are never counted). */
export async function getAchievements(teamId: string): Promise<AchievementRow[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_achievements", { p_team_id: teamId });
  if (error) {
    if (error.code === "42501") notFound();
    throw new Error(error.message);
  }
  return data ?? [];
}

/** The team's action items (open first, done last). Insight details are empty for non-viewers. */
export async function getActionItems(teamId: string): Promise<ActionItem[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_action_items", { p_team_id: teamId });
  if (error) {
    if (error.code === "42501") notFound();
    throw new Error(error.message);
  }
  if (!data?.length) return [];
  const cipher = await getTeamCipher(teamId);
  return data.map((r) => ({
    id: r.id,
    title: cipher.read(r.title_enc, r.title) ?? "",
    entryId: r.entry_id,
    fieldLabel: r.field_label,
    fieldEmoji: r.field_emoji,
    sourceContent: cipher.read(r.source_content_enc, r.source_content),
    createdAt: r.created_at,
    createdByName: r.created_by_name,
    doneAt: r.done_at,
    doneByName: r.done_by_name,
    canDelete: r.can_delete,
    assignees: r.assignees ?? [],
  }));
}
