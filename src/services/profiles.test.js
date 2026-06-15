import { beforeEach, describe, expect, it, vi } from "vitest";

const requireSupabase = vi.fn();

vi.mock("../lib/supabase.js", () => ({
  requireSupabase,
}));

function createUpdateBuilder(result) {
  const builder = {
    update: vi.fn(() => builder),
    eq: vi.fn(() => builder),
    select: vi.fn(() => builder),
    maybeSingle: vi.fn().mockResolvedValue(result),
  };
  return builder;
}

function createInsertBuilder(result) {
  const builder = {
    insert: vi.fn(() => builder),
    select: vi.fn(() => builder),
    single: vi.fn().mockResolvedValue(result),
  };
  return builder;
}

describe("profile service", () => {
  beforeEach(() => {
    requireSupabase.mockReset();
  });

  it("updates an existing profile without requiring an upsert", async () => {
    const updatedProfile = { id: "user-1", avatar_path: "user-1/avatar-new.jpg" };
    const updateBuilder = createUpdateBuilder({ data: updatedProfile, error: null });
    const client = { from: vi.fn(() => updateBuilder) };
    requireSupabase.mockReturnValue(client);

    const { saveProfile } = await import("./profiles.js");
    const result = await saveProfile("user-1", { avatar_path: updatedProfile.avatar_path });

    expect(updateBuilder.update).toHaveBeenCalledWith({ avatar_path: updatedProfile.avatar_path });
    expect(result).toEqual(updatedProfile);
    expect(client.from).toHaveBeenCalledOnce();
  });

  it("inserts a profile when the auth user has no profile row yet", async () => {
    const insertedProfile = { id: "user-2", avatar_path: "user-2/avatar-new.jpg" };
    const updateBuilder = createUpdateBuilder({ data: null, error: null });
    const insertBuilder = createInsertBuilder({ data: insertedProfile, error: null });
    const client = {
      from: vi.fn().mockReturnValueOnce(updateBuilder).mockReturnValueOnce(insertBuilder),
    };
    requireSupabase.mockReturnValue(client);

    const { saveProfile } = await import("./profiles.js");
    const result = await saveProfile("user-2", { avatar_path: insertedProfile.avatar_path });

    expect(insertBuilder.insert).toHaveBeenCalledWith(insertedProfile);
    expect(result).toEqual(insertedProfile);
  });
});
