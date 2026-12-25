import { createHmac } from "node:crypto";
import { afterEach, describe, expect, it } from "vitest";
import { promptExportKey } from "./prompt-export-key";

const previous = {
  configured: process.env.ADMIN_FEATURE_PROMPT_FULL_EXPORT_KEY,
  api: process.env.ADMIN_API_KEY,
  session: process.env.ADMIN_SESSION_SECRET,
};

afterEach(() => {
  for (const [name, value] of Object.entries({
    ADMIN_FEATURE_PROMPT_FULL_EXPORT_KEY: previous.configured,
    ADMIN_API_KEY: previous.api,
    ADMIN_SESSION_SECRET: previous.session,
  })) {
    if (value === undefined) delete process.env[name];
    else process.env[name] = value;
  }
});

describe("prompt export capability key", () => {
  it("derives a dedicated key when both deployed secrets exist", () => {
    delete process.env.ADMIN_FEATURE_PROMPT_FULL_EXPORT_KEY;
    process.env.ADMIN_API_KEY = "a".repeat(40);
    process.env.ADMIN_SESSION_SECRET = "s".repeat(40);
    expect(promptExportKey()).toBe(createHmac("sha256", "s".repeat(40))
      .update(`eva:prompt-full-export:v1:${"a".repeat(40)}`).digest("hex"));
  });

  it("stays disabled if either base secret is absent", () => {
    delete process.env.ADMIN_FEATURE_PROMPT_FULL_EXPORT_KEY;
    delete process.env.ADMIN_SESSION_SECRET;
    process.env.ADMIN_API_KEY = "a".repeat(40);
    expect(promptExportKey()).toBe("");
  });
});
