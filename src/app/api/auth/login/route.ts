import { createHash, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { createSession, SESSION_COOKIE, sessionCookieOptions } from "@/lib/session";

const attempts = new Map<string, { count: number; resetAt: number }>();

function loginError(request: Request, code: "invalid" | "limited", nativeForm: boolean) {
  if (nativeForm) {
    const url = new URL("/login", request.url);
    url.searchParams.set("error", code);
    return new Response(null, { status: 303, headers: { Location: url.toString(), "Cache-Control": "no-store" } });
  }
  return Response.json({ error: code === "limited" ? "too_many_attempts" : "unauthorized" }, {
    status: code === "limited" ? 429 : 401,
    headers: { "Cache-Control": "no-store" },
  });
}

export async function POST(request: Request) {
  const nativeForm = request.headers.get("content-type")?.includes("application/x-www-form-urlencoded") ?? false;
  const ip = request.headers.get("cf-connecting-ip") || request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const now = Date.now();
  if (attempts.size > 5000) {
    for (const [address, entry] of attempts) if (entry.resetAt <= now) attempts.delete(address);
  }
  const current = attempts.get(ip);
  if (current && current.resetAt > now && current.count >= 8) return loginError(request, "limited", nativeForm);
  if (!current || current.resetAt <= now) attempts.set(ip, { count: 1, resetAt: now + 15 * 60_000 });
  else current.count += 1;

  try {
    const expected = process.env.ADMIN_DASHBOARD_PASSWORD || "";
    const password = nativeForm
      ? (await request.formData()).get("password")
      : ((await request.json()) as { password?: unknown }).password;
    if (expected.length < 16 || typeof password !== "string") return loginError(request, "invalid", nativeForm);
    const expectedHash = createHash("sha256").update(expected).digest();
    const providedHash = createHash("sha256").update(password).digest();
    if (!timingSafeEqual(expectedHash, providedHash)) return loginError(request, "invalid", nativeForm);
    const jar = await cookies();
    jar.set(SESSION_COOKIE, createSession(), sessionCookieOptions());
    attempts.delete(ip);
    if (nativeForm) return new Response(null, { status: 303, headers: { Location: new URL("/", request.url).toString(), "Cache-Control": "no-store" } });
    return Response.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return loginError(request, "invalid", nativeForm);
  }
}
