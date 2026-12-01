import { spawnSync } from "node:child_process";
import { describe, it, expect } from "vitest";
import { identityConfig } from "@/modules/identity/policy";
const fakeSecret = "test-only-not-a-real-credential-".repeat(3);
const configured = {
  NODE_ENV: "test" as const,
  APP_ENV: "staging",
  CATALOG_MODE: "live",
  SEO_INDEXING_ENABLED: "false",
  NEXT_PUBLIC_APP_URL: "https://values-service-check.vercel.app",
  AUTH_BASE_URL: "https://values-service-check.vercel.app",
  AUTH_SECRET: fakeSecret,
  DATABASE_URL:
    "postgresql://test_user:test_password@db.hosted-provider.net/values?sslmode=verify-full",
};
type Report = {
  ready: boolean;
  target: string;
  scope: string;
  checks: { id: string; status: string; message: string }[];
};
function run(patch: Record<string, string> = {}, args = ["staging", "--json"]) {
  // No inherited developer credentials, local dotenv loading, or provider connections.
  return spawnSync(
    process.execPath,
    ["scripts/check-deployment.mjs", ...args],
    { encoding: "utf8", env: { ...configured, ...patch }, timeout: 5000 },
  );
}
function inspect(patch: Record<string, string> = {}, target = "staging") {
  const r = run(patch, [target, "--json"]);
  expect(r.error).toBeUndefined();
  expect(r.stderr).toBe("");
  expect(r.status).toBe(1);
  return JSON.parse(r.stdout) as Report;
}
function status(report: Report, id: string) {
  return report.checks.find((c) => c.id === id)?.status;
}
describe("offline deployment readiness never claims release from flags", () => {
  it("reports configuration syntax separately from verification and remains blocked", () => {
    const r = inspect();
    expect(r.ready).toBe(false);
    expect(r.target).toBe("staging");
    expect(status(r, "APP_ORIGIN")).toBe("configured");
    expect(status(r, "DATABASE_CONFIGURATION")).toBe("configured");
    expect(status(r, "HOSTED_AUTH_UNIMPLEMENTED")).toBe("blocked");
    expect(status(r, "DATABASE_RELEASE_EVIDENCE")).toBe("manual");
    expect(r.scope).toContain("Offline");
  });
  it("fails closed with an empty environment and does not silently read local .env", () => {
    const r = spawnSync(
      process.execPath,
      ["scripts/check-deployment.mjs", "--json"],
      { encoding: "utf8", env: { NODE_ENV: "test" }, timeout: 5000 },
    );
    expect(r.status).toBe(1);
    expect(status(JSON.parse(r.stdout), "DATABASE_CONFIGURATION")).toBe(
      "blocked",
    );
    expect(status(JSON.parse(r.stdout), "AUTH_SECRET")).toBe("blocked");
  });
  it.each([
    "",
    "postgresql://u:p@127.0.0.1:5433/values?sslmode=require",
    "postgresql://u:p@[::1]/values?sslmode=require",
    "postgresql://u:p@db.internal/values?sslmode=require",
    "postgresql://u:p@db.example.com/values?sslmode=require",
    "https://db.hosted-provider.net/values",
    "postgresql://u:p@db.hosted-provider.net/values?sslmode=disable",
    "postgresql://u:p@db.hosted-provider.net/values?sslmode=require&sslmode=disable",
    "postgresql://u@db.hosted-provider.net/values?sslmode=require",
  ])(
    "rejects a missing or unsafe hosted database configuration (%#)",
    (DATABASE_URL) => {
      expect(status(inspect({ DATABASE_URL }), "DATABASE_CONFIGURATION")).toBe(
        "blocked",
      );
    },
  );
  it.each([
    "http://values-service-check.vercel.app",
    "https://localhost",
    "https://values.example.com",
    "https://user:private@values-service-check.vercel.app",
    "https://values-service-check.vercel.app/path",
    "https://values-service-check.vercel.app?secret=private",
    "https://values-service-check.vercel.app#fragment",
  ])("rejects unsafe application origins (%#)", (NEXT_PUBLIC_APP_URL) => {
    expect(status(inspect({ NEXT_PUBLIC_APP_URL }), "APP_ORIGIN")).toBe(
      "blocked",
    );
  });
  it("checks exact auth origins, secret length, live inventory and indexing boundaries", () => {
    const r = inspect({
      AUTH_BASE_URL: "https://different-host.vercel.app",
      AUTH_SECRET: "short",
      CATALOG_MODE: "preview",
      SEO_INDEXING_ENABLED: "true",
    });
    for (const id of [
      "AUTH_ORIGIN",
      "AUTH_SECRET",
      "LIVE_CATALOG",
      "INDEXING_DISABLED",
    ])
      expect(status(r, id)).toBe("blocked");
  });
  it.each([
    "*",
    "https://*.vercel.app",
    "http://localhost:3000",
    "https://other.vercel.app/path",
  ])("rejects unapproved origin syntax (%#)", (AUTH_TRUSTED_ORIGINS) => {
    expect(status(inspect({ AUTH_TRUSTED_ORIGINS }), "TRUSTED_ORIGINS")).toBe(
      "blocked",
    );
  });
  it("accepts exact HTTPS additional-origin syntax without claiming approval", () => {
    expect(
      status(
        inspect({ AUTH_TRUSTED_ORIGINS: "https://another-host.vercel.app" }),
        "TRUSTED_ORIGINS",
      ),
    ).toBe("configured");
  });
  it("never serializes URLs, passwords, secrets or injected environment values", () => {
    const r = run({
      NEXT_PUBLIC_PRIVATE_KEY: "redaction-canary-DO-NOT-PRINT",
      AUTH_BASE_URL: "https://name:private-marker@host.vercel.app",
    });
    expect(r.status).toBe(1);
    for (const value of [
      fakeSecret,
      configured.DATABASE_URL,
      "test_password",
      "redaction-canary-DO-NOT-PRINT",
      "private-marker",
    ])
      expect(r.stdout + r.stderr).not.toContain(value);
    expect(status(JSON.parse(r.stdout), "PUBLIC_SECRET_BOUNDARY")).toBe(
      "blocked",
    );
  });
  it("detects an auth secret hidden in an otherwise public value", () => {
    expect(
      status(
        inspect({ NEXT_PUBLIC_COPY: `prefix ${fakeSecret}` }),
        "PUBLIC_SECRET_BOUNDARY",
      ),
    ).toBe("blocked");
  });
  it("cannot be cleared by forged release approval or email configuration flags", () => {
    const r = inspect({
      DEPLOYMENT_READY: "true",
      EMAIL_VERIFIED: "true",
      AUTH_EMAIL_MODE: "external",
      HOSTED_AUTH_READY: "true",
    });
    expect(r.ready).toBe(false);
    expect(status(r, "HOSTED_AUTH_UNIMPLEMENTED")).toBe("blocked");
    expect(() =>
      identityConfig({ ...configured, VERCEL: "1", AUTH_EMAIL_MODE: "local" }),
    ).toThrow();
  });
  it("adds current commerce and market-policy gates for a public launch", () => {
    const r = inspect({ APP_ENV: "production" }, "public-launch");
    expect(status(r, "APP_ENV")).toBe("configured");
    expect(status(r, "COMMERCE_UNIMPLEMENTED")).toBe("blocked");
    expect(status(r, "MARKET_POLICY_UNRESOLVED")).toBe("manual");
    expect(r.ready).toBe(false);
  });
  it("distinguishes usage errors without reflecting unsafe arguments", () => {
    for (const args of [
      ["unsafe-secret-argument"],
      ["staging", "public-launch"],
      ["--json", "--json"],
    ]) {
      const r = run({}, args);
      expect(r.status).toBe(2);
      expect(r.stdout).toBe("");
      expect(r.stderr).toContain("Usage:");
      expect(r.stderr).not.toContain("unsafe-secret-argument");
    }
  });
  it("provides a human-readable blocked result without raw values", () => {
    const r = run({}, ["staging"]);
    expect(r.status).toBe(1);
    expect(r.stdout).toContain("staging — BLOCKED");
    expect(r.stdout).toContain("No deployment was attempted");
    expect(r.stdout).not.toContain(fakeSecret);
  });
});
