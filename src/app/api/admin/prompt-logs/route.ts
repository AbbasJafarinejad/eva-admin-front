import { apiErrorResponse, requestAdminApi } from "@/lib/admin-api";
import { hasAdminSession } from "@/lib/session";

export async function GET(request: Request) {
  try {
    if (!(await hasAdminSession())) return Response.json({ error: "unauthorized" }, { status: 401, headers: { "Cache-Control": "no-store" } });
    const featureKey = process.env.ADMIN_FEATURE_PROMPT_FULL_EXPORT_KEY || "";
    if (featureKey.length < 16) return Response.json({ error: "feature_disabled" }, { status: 503, headers: { "Cache-Control": "no-store" } });
    // Tie the upstream fetch to the client connection so aborts propagate, while still applying a sane timeout.
    const upstream = await requestAdminApi("prompt-logs", "", { signal: request.signal, headers: { "X-Admin-Feature-Key": featureKey } });
    // Stream the upstream body through without buffering to avoid loading large ZIPs into memory.
    return new Response(upstream.body, {
      headers: {
        "Content-Type": "application/zip",
        "Content-Disposition": 'attachment; filename="eva-prompt-logs.zip"',
        "Cache-Control": "no-store",
      },
    });
  } catch (error) { return apiErrorResponse(error); }
}
