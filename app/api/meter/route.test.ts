import { beforeEach, describe, expect, it, vi } from "vitest";
import type { NextRequest } from "next/server";

const mocks = vi.hoisted(() => ({ userId: vi.fn(), save: vi.fn() }));
vi.mock("@/lib/supabase/auth-helper", () => ({ getAuthenticatedUserId: mocks.userId }));
vi.mock("@/lib/meter/server", () => ({ saveAnswers: mocks.save }));

import { PUT } from "./route";

const answers = { records: 0, repeat: 1, checking: 2, ahead: 0, ai: 1 };
const put = (body: unknown) =>
  PUT(new Request("http://localhost/api/meter", { method: "PUT", body: JSON.stringify(body) }) as unknown as NextRequest);

beforeEach(() => {
  mocks.userId.mockReset().mockResolvedValue("user-1");
  mocks.save.mockReset().mockResolvedValue(true);
});

describe("saving the five answers", () => {
  it("saves them for the signed-in person, whoever the body names", async () => {
    expect((await put({ answers, user_id: "someone-else" })).status).toBe(200);
    expect(mocks.save).toHaveBeenCalledWith("user-1", answers);
  });

  it("records a skip, so the questions aren't asked again", async () => {
    expect((await put({ skipped: true })).status).toBe(200);
    expect(mocks.save).toHaveBeenCalledWith("user-1", null);
  });

  it("refuses a stranger and a bad body without saving", async () => {
    expect((await put({ answers: { ...answers, ai: 9 } })).status).toBe(400);
    mocks.userId.mockResolvedValue(null);
    expect((await put({ answers })).status).toBe(401);
    expect(mocks.save).not.toHaveBeenCalled();
  });

  it("says so when the save fails, rather than claiming it worked", async () => {
    mocks.save.mockResolvedValue(false);
    expect((await put({ answers })).status).toBe(503);
  });
});
