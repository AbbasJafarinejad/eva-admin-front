import { createHmac } from "node:crypto";

export function promptExportKey(): string {
  const configured = (process.env.ADMIN_FEATURE_PROMPT_FULL_EXPORT_KEY || "").trim();
  if (configured) return configured;
  const apiKey = (process.env.ADMIN_API_KEY || "").trim();
  const sessionSecret = (process.env.ADMIN_SESSION_SECRET || "").trim();
  if (apiKey.length < 32 || sessionSecret.length < 32) return "";
  return createHmac("sha256", sessionSecret)
    .update(`eva:prompt-full-export:v1:${apiKey}`)
    .digest("hex");
}
