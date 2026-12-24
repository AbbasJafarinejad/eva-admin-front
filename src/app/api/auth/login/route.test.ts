import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/headers", () => ({ cookies: vi.fn(async () => ({ set: vi.fn() })) }));
vi.mock("@/lib/session", () => ({
  SESSION_COOKIE: "eva_admin_session",
  createSession: vi.fn(() => "signed-session"),
  sessionCookieOptions: vi.fn(() => ({ httpOnly: true })),
}));

import { POST } from "./route";

describe("admin login transport", () => {
  beforeEach(() => { process.env.ADMIN_DASHBOARD_PASSWORD = "test-password-123456789"; });

  it("redirects a native POST without putting the password in the URL", async () => {
    const body = new URLSearchParams({ password: "test-password-123456789" });
    const res = await POST(new Request("https://admin.example.test/api/auth/login", {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded", "cf-connecting-ip": "192.0.2.17" },
      body,
    }));
    expect(res.status).toBe(303);
    expect(res.headers.get("location")).toBe("https://admin.example.test/");
  });

  it("keeps JSON login behavior", async () => {
    const res = await POST(new Request("https://admin.example.test/api/auth/login", {
      method: "POST",
      headers: { "content-type": "application/json", "cf-connecting-ip": "192.0.2.18" },
      body: JSON.stringify({ password: "test-password-123456789" }),
    }));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
  });

  it("redirects an invalid native POST with only an error code", async () => {
    const body = new URLSearchParams({ password: "wrong-password-123456" });
    const res = await POST(new Request("https://admin.example.test/api/auth/login", {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded", "cf-connecting-ip": "192.0.2.19" },
      body,
    }));
    expect(res.status).toBe(303);
    expect(res.headers.get("location")).toBe("https://admin.example.test/login?error=invalid");
  });
});
