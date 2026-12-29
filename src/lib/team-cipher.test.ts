// @vitest-environment node
import { randomBytes } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { encryptText } from "./content-cipher";

const rpc = vi.fn();
vi.mock("@/lib/supabase/server", () => ({ createServiceClient: vi.fn(async () => ({ rpc })) }));

const TEAM = "0b7c3f0e-6a55-4c39-9d2c-0c9d4b1f2a11";
const key = randomBytes(32);

async function load() {
  vi.resetModules(); // every test starts like a new server instance
  return import("./team-cipher");
}

beforeEach(() => {
  rpc.mockReset().mockResolvedValue({ data: key.toString("base64"), error: null });
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("getTeamCipher", () => {
  it("encrypts and reads back", async () => {
    const cipher = await (await load()).getTeamCipher(TEAM);
    const value = cipher.encrypt("שלום");
    expect(value).not.toContain("שלום");
    expect(cipher.read(value, null)).toBe("שלום");
  });

  it("reads rows that were not converted yet, and prefers the encrypted text", async () => {
    const cipher = await (await load()).getTeamCipher(TEAM);
    expect(cipher.read(null, "old row")).toBe("old row");
    expect(cipher.read(cipher.encrypt("new"), "old")).toBe("new");
    expect(cipher.read(null, null)).toBeNull();
  });

  it("fetches a key once per server instance", async () => {
    const { getTeamCipher } = await load();
    await getTeamCipher(TEAM);
    await getTeamCipher(TEAM);
    expect(rpc).toHaveBeenCalledExactlyOnceWith("get_team_key", { p_team_id: TEAM });
  });

  it("fails without a key and tries again next time", async () => {
    const { getTeamCipher } = await load();
    rpc.mockResolvedValueOnce({ data: null, error: null });
    await expect(getTeamCipher(TEAM)).rejects.toThrow(/no encryption key/);
    rpc.mockResolvedValueOnce({ data: null, error: { message: "down" } });
    await expect(getTeamCipher(TEAM)).rejects.toThrow(/down/);
    await expect(getTeamCipher(TEAM)).resolves.toBeDefined();
  });

  it("shows a placeholder for an unreadable text without logging it", async () => {
    const { getTeamCipher, UNREADABLE_TEXT } = await load();
    const foreign = encryptText(randomBytes(32), TEAM, "other");
    expect((await getTeamCipher(TEAM)).read(foreign, null)).toBe(UNREADABLE_TEXT);
    expect(JSON.stringify(vi.mocked(console.error).mock.calls)).not.toContain(foreign);
  });
});

describe("getPublicLinkCipher", () => {
  it("uses the key of the team behind the link", async () => {
    rpc.mockResolvedValueOnce({ data: [{ team_id: TEAM, key: key.toString("base64") }], error: null });
    const { getPublicLinkCipher, getTeamCipher } = await load();
    const value = (await getPublicLinkCipher("t"))!.encrypt("hello");
    expect((await getTeamCipher(TEAM)).read(value, null)).toBe("hello");
  });

  it("is null when the link is off", async () => {
    rpc.mockResolvedValueOnce({ data: [], error: null });
    expect(await (await load()).getPublicLinkCipher("t")).toBeNull();
  });
});
