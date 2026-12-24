import { beforeEach, describe, expect, it, vi } from "vitest";

let token: string | undefined;
vi.mock("next/headers", () => ({ cookies: vi.fn(async () => ({ get: () => token ? { value: token } : undefined })) }));

import { createSession, hasAdminSession } from "./session";

describe("admin session rotation", () => {
  beforeEach(() => {
    process.env.ADMIN_SESSION_SECRET = "local-test-session-secret-123456789012345";
    process.env.ADMIN_DASHBOARD_PASSWORD = "first-password-123456";
    token = undefined;
  });

  it("invalidates an issued session after dashboard password rotation", async () => {
    token = createSession();
    expect(await hasAdminSession()).toBe(true);
    process.env.ADMIN_DASHBOARD_PASSWORD = "second-password-123456";
    expect(await hasAdminSession()).toBe(false);
  });
});
