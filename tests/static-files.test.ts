// Cloudflare Pages serves index.html for any missing path, so a missing
// robots.txt or llms.txt is answered with the app's HTML (seen live
// 2026-12-22: Lighthouse "robots.txt is not valid"). Keep real files in public/.
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const read = (f: string) => readFileSync(resolve(__dirname, "../public", f), "utf8");

describe("static text files", () => {
  it("robots.txt is plain robots rules, not HTML", () => {
    const t = read("robots.txt");
    expect(t).toMatch(/^User-agent: \*/m);
    expect(t).not.toMatch(/<html|<!doctype/i);
  });
  it("llms.txt is markdown that points agents to the weather agent", () => {
    const t = read("llms.txt");
    expect(t.startsWith("# ")).toBe(true);
    expect(t).toContain("https://x402-weather-agent.onrender.com");
    expect(t).not.toMatch(/<html|<!doctype/i);
  });
});
