import { apiErrorResponse, requestAdminApi } from "@/lib/admin-api";

export async function GET(request: Request) {
  try {
    const raw = Number(new URL(request.url).searchParams.get("hours") || 24);
    const hours = Number.isInteger(raw) && raw >= 1 && raw <= 168 ? raw : 24;
    const upstream = await requestAdminApi("turn-health", `?hours=${hours}`, { signal: request.signal });
    return Response.json(await upstream.json(), { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
