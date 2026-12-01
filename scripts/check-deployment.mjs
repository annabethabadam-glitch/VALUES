// Offline, read-only diagnostics. Never print environment values or contact providers.
import { isIP } from "node:net";

const usage = "Usage: npm run deploy:check -- [staging|public-launch] [--json]";
const args = process.argv.slice(2);
const targets = args.filter((a) => a !== "--json");
if (
  targets.length > 1 ||
  args.filter((a) => a === "--json").length > 1 ||
  (targets.length && !["staging", "public-launch"].includes(targets[0]))
) {
  console.error(usage);
  process.exitCode = 2;
} else {
  try {
    const report = assess(process.env, targets[0] ?? "staging");
    if (args.includes("--json")) console.log(JSON.stringify(report, null, 2));
    else {
      console.log(`VALUES deployment check: ${report.target} — BLOCKED`);
      console.log(report.scope);
      for (const check of report.checks)
        console.log(
          `[${check.status.toUpperCase()}] ${check.id}: ${check.message}`,
        );
      console.log("See docs/service-setup.md. No deployment was attempted.");
    }
    // This revision cannot approve any hosted authentication or commercial release.
    process.exitCode = report.ready ? 0 : 1;
  } catch {
    console.error(
      "Deployment check could not complete. No values were logged; no deployment was attempted.",
    );
    process.exitCode = 2;
  }
}

function publicHostname(hostname) {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, "");
  // Require a public DNS name. This is syntax validation, not DNS/SSRF protection or a reachability test.
  return (
    !isIP(host) &&
    host.includes(".") &&
    !host.endsWith(".") &&
    /^[a-z0-9.-]+$/.test(host) &&
    host
      .split(".")
      .every((label) => /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/.test(label)) &&
    ![
      "localhost",
      "local",
      "internal",
      "test",
      "invalid",
      "example",
      "example.com",
      "example.net",
      "example.org",
      "e2b.app",
    ].some((suffix) => host === suffix || host.endsWith(`.${suffix}`))
  );
}
function origin(value) {
  try {
    const u = new URL(value ?? "");
    if (
      u.protocol !== "https:" ||
      u.username ||
      u.password ||
      u.search ||
      u.hash ||
      u.pathname !== "/" ||
      u.port ||
      !publicHostname(u.hostname)
    )
      return null;
    return u.origin;
  } catch {
    return null;
  }
}
function databaseConfigured(value) {
  try {
    const u = new URL(value ?? "");
    return (
      ["postgres:", "postgresql:"].includes(u.protocol) &&
      publicHostname(u.hostname) &&
      !!u.username &&
      !!u.password &&
      u.pathname.length > 1 &&
      !u.hash &&
      u.searchParams.getAll("sslmode").length === 1 &&
      ["require", "verify-ca", "verify-full"].includes(
        u.searchParams.get("sslmode"),
      )
    );
  } catch {
    return false;
  }
}
function assess(env, target) {
  const checks = [];
  function config(id, configured, success, failure) {
    checks.push({
      id,
      status: configured ? "configured" : "blocked",
      message: configured ? success : failure,
    });
  }
  function gate(id, status, message) {
    checks.push({ id, status, message });
  }
  const appOrigin = origin(env.NEXT_PUBLIC_APP_URL);
  config(
    "APP_ORIGIN",
    !!appOrigin,
    "HTTPS public-origin syntax is configured; domain ownership/TLS are untested.",
    "Set NEXT_PUBLIC_APP_URL to the approved HTTPS hosted origin, not localhost, an IP, placeholder or sandbox URL.",
  );
  config(
    "DATABASE_CONFIGURATION",
    databaseConfigured(env.DATABASE_URL),
    "Remote PostgreSQL URL syntax with explicit TLS mode is configured; connection, certificate verification, pooling and permissions are untested.",
    "Supply a private hosted PostgreSQL DATABASE_URL with credentials, database name and an explicit supported sslmode. Local, IP-only, placeholder and non-PostgreSQL URLs do not qualify.",
  );
  config(
    "APP_ENV",
    env.APP_ENV === (target === "public-launch" ? "production" : "staging"),
    "Application environment label matches the requested target; this does not enable hosted authentication.",
    target === "public-launch"
      ? "Public-launch inspection expects APP_ENV=production. This is not permission to enable launch."
      : "Hosted staging inspection expects APP_ENV=staging, isolated from production data.",
  );
  config(
    "LIVE_CATALOG",
    env.CATALOG_MODE === "live",
    "Live-only catalog policy configured; actual catalog/database availability is untested.",
    "Set CATALOG_MODE=live for hosted service preparation; never deploy fictional preview inventory as real products.",
  );
  config(
    "INDEXING_DISABLED",
    env.SEO_INDEXING_ENABLED === "false",
    "Indexing is explicitly disabled while release gates remain open.",
    "Keep SEO_INDEXING_ENABLED=false until the separate indexing and launch review; do not publish unfinished services to search engines.",
  );
  config(
    "AUTH_SECRET",
    typeof env.AUTH_SECRET === "string" && env.AUTH_SECRET.length >= 48,
    "A sufficiently long secret is present; randomness, storage, rotation and recovery are untested.",
    "Generate a private AUTH_SECRET of at least 48 characters through secure runtime configuration. Do not paste it into chat.",
  );
  config(
    "AUTH_ORIGIN",
    !!appOrigin && origin(env.AUTH_BASE_URL) === appOrigin,
    "Authentication origin matches the public application origin; hosted callbacks/cookies are untested.",
    "Set AUTH_BASE_URL to the same approved HTTPS origin as NEXT_PUBLIC_APP_URL.",
  );
  const trusted = (env.AUTH_TRUSTED_ORIGINS ?? "")
    .split(",")
    .filter((s) => s.trim());
  config(
    "TRUSTED_ORIGINS",
    trusted.every((s) => origin(s.trim()) === s.trim()),
    "Additional trusted-origin syntax is restricted to exact public HTTPS origins; an empty list adds no extra trust.",
    "Remove wildcard, local, credential-bearing, path/query or insecure additional origins. Only explicitly approved exact HTTPS origins belong here.",
  );
  const leaked = Object.entries(env).some(
    ([key, value]) =>
      key.startsWith("NEXT_PUBLIC_") &&
      (/SECRET|PASSWORD|TOKEN|PRIVATE_KEY|DATABASE_URL|SMTP|API_KEY/i.test(
        key,
      ) ||
        (env.AUTH_SECRET?.length >= 48 &&
          typeof value === "string" &&
          value.includes(env.AUTH_SECRET))),
  );
  config(
    "PUBLIC_SECRET_BOUNDARY",
    !leaked,
    "No recognized secret-like NEXT_PUBLIC key or duplicated auth secret detected; this limited scan is not a secrets audit.",
    "Remove secret-like variables from the NEXT_PUBLIC namespace and rotate any exposed secrets. Names and values are intentionally omitted.",
  );
  // Code capabilities, not operator-supplied booleans. Environment flags cannot clear these gates.
  gate(
    "HOSTED_AUTH_UNIMPLEMENTED",
    "blocked",
    "This revision deliberately rejects authentication in every Vercel environment and APP_ENV=production. No external email adapter/outbox or production staff bootstrap/recovery exists. Environment variables cannot bypass this gate.",
  );
  gate(
    "DATABASE_RELEASE_EVIDENCE",
    "manual",
    "Verify a real hosted connection, certificate validation, role privileges, isolated staging migrations, backups/restore and rollback. This command connects to nothing and migrates nothing.",
  );
  gate(
    "EMAIL_RELEASE_EVIDENCE",
    "manual",
    "Approve a transactional email provider, verified sender, budget, delivery/retry/retention and password-reset/invitation tests. A website .vercel.app address does not supply a sender domain.",
  );
  gate(
    "OPERATIONS_APPROVAL",
    "manual",
    "Obtain project/team and spend approval, review hosting-plan eligibility, verify monitoring and name incident/recovery owners before deployment. No paid resources or Vercel project are created by this command.",
  );
  if (target === "public-launch") {
    gate(
      "COMMERCE_UNIMPLEMENTED",
      "blocked",
      "Seller applications/approved store ownership, private uploads/moderation, verified payments, immutable accounting, purchased downloads and payouts remain unimplemented. Do not launch a functioning marketplace claim.",
    );
    gate(
      "MARKET_POLICY_UNRESOLVED",
      "manual",
      "UK registration is owner-stated, not independently verified. Confirm exact excluded countries and buyer/seller/browsing scope, provider coverage, currency, tax/contracts and legal restrictions. No country blocking is implemented.",
    );
  }
  return {
    target,
    ready: !checks.some((c) => c.status !== "configured"),
    scope:
      "Offline configuration inspection only. No environment values, URLs or credentials are included; no network, DNS, database, provider, migration or deployment operations run. Configured does not mean verified or launch-ready.",
    checks,
  };
}
