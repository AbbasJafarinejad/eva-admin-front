import { apiErrorResponse, requestAdminApi } from "@/lib/admin-api";
import { hasAdminSession } from "@/lib/session";
import { tehranDateWindow } from "@/lib/date-window";
import { tehranDateString } from "@/lib/dates";
import { promptExportKey } from "@/lib/prompt-export-key";

function buildQuery(search: string) {
  const params = new URLSearchParams(search);
  const out = new URLSearchParams();
  const allow = new Set(["from", "to", "source", "channel", "model", "status", "silence", "content", "format"]);
  for (const [k, v] of params.entries()) {
    if (!v || !allow.has(k)) continue;
    out.set(k, v);
  }
  if (!out.get("content")) out.set("content", "meta");
  if (!out.get("source") && out.get("channel")) out.set("source", out.get("channel")!);
  if (!out.get("format")) out.set("format", "jsonl");
  const today = tehranDateString(new Date());
  const from = out.get("from") || out.get("to") || today;
  const to = out.get("to") || out.get("from") || today;
  const { start: startISO, end: endISO } = tehranDateWindow(from, to);
  const fwd = new URLSearchParams();
  if (startISO) fwd.set("start", startISO);
  if (endISO) fwd.set("end", endISO);
  for (const k of ["source", "model", "status", "silence", "content", "format"] as const) {
    const v = out.get(k);
    if (v) fwd.set(k, v);
  }
  const qs = fwd.toString();
  return {
    query: qs ? `?${qs}` : "",
    content: out.get("content") || "meta",
    fromLocal: from.replaceAll("-", ""),
    toLocal: to.replaceAll("-", ""),
  };
}

function makeFilename(fromLocal: string, toLocal: string, content: string) {
  const s = fromLocal || "start";
  const e = toLocal || "end";
  const tag = content === "full" ? "full" : "meta";
  return `eva-prompt-logs-${s || "start"}-${e || "end"}-${tag}.zip`;
}

export async function GET(request: Request) {
  try {
    if (!(await hasAdminSession())) {
      return Response.json({ error: "unauthorized" }, { status: 401, headers: { "Cache-Control": "no-store" } });
    }
    const url = new URL(request.url);
    const { query, content, fromLocal, toLocal } = buildQuery(url.search);
    const headers: Record<string, string> = {};
    if (content === "full") {
      const featureKey = promptExportKey();
      if (featureKey.length < 16) {
        return Response.json({ error: "feature_disabled" }, { status: 503, headers: { "Cache-Control": "no-store" } });
      }
      headers["X-Admin-Feature-Key"] = featureKey;
    }
    const upstream = await requestAdminApi("v1/prompt-logs/export", query, { signal: request.signal, headers });
    const filename = makeFilename(fromLocal, toLocal, content);
    // Propagate known export coverage headers if present (e.g., X-Export-Truncated, X-Export-Count)
    const xTruncated = upstream.headers.get("X-Export-Truncated") || "";
    const xCount = upstream.headers.get("X-Export-Count") || "";
    return new Response(upstream.body, {
      headers: {
        "Content-Type": "application/zip",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store",
        ...(xTruncated ? { "X-Export-Truncated": xTruncated } : {}),
        ...(xCount ? { "X-Export-Count": xCount } : {}),
      },
    });
  } catch (error) {
    return apiErrorResponse(error);
  }
}

