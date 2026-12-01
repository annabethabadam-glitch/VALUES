import { describe, it, expect } from "vitest";
import {
  canIndex,
  canonicalUrl,
  serializeJsonLd,
  siteOrigin,
} from "@/modules/seo/config";
import {
  draftMetadataSchema,
  fileIssue,
  attachmentIssue,
  validateDraft,
  MAX_FILE_BYTES,
  MAX_DRAFT_BYTES,
  type LocalDraft,
} from "@/modules/drafts/contracts";
const live = {
  NEXT_PUBLIC_APP_URL: "https://values-market.com",
  APP_ENV: "production",
  CATALOG_MODE: "live",
  SEO_INDEXING_ENABLED: "true",
};
describe("discoverability safety", () => {
  it("requires explicit live production indexing consent", () => {
    expect(canIndex(live)).toBe(true);
    for (const override of [
      { SEO_INDEXING_ENABLED: "false" },
      { APP_ENV: "staging" },
      { CATALOG_MODE: "preview" },
      { CATALOG_MODE: undefined },
      { CATALOG_MODE: "typo" },
      { VERCEL_ENV: "preview" },
    ])
      expect(canIndex({ ...live, ...override })).toBe(false);
    expect(canIndex({})).toBe(false);
  });
  it.each([
    "https://values.vercel.app",
    "https://3000-test.e2b.app",
    "http://values-market.com",
    "https://127.0.0.1",
    "https://[::1]",
    "https://values.test",
    "https://values.local",
    "https://values.invalid",
  ])("keeps %s unindexed", (NEXT_PUBLIC_APP_URL) =>
    expect(canIndex({ ...live, NEXT_PUBLIC_APP_URL })).toBe(false),
  );
  it("strips query and fragment and rejects external canonical paths", () => {
    expect(canonicalUrl("/marketplace?q=a#x", live)).toBe(
      "https://values-market.com/marketplace",
    );
    for (const path of ["https://evil.com", "//evil.com", "/\\evil.com"])
      expect(() => canonicalUrl(path, live)).toThrow();
    expect(
      siteOrigin({
        NEXT_PUBLIC_APP_URL: "https://user:pass@values-market.com",
      }),
    ).toBe("http://localhost:3000");
  });
  it("cannot close a JSON-LD script element", () => {
    const input = { name: '</script><script>alert("x")</script>&\u2028' };
    const text = serializeJsonLd(input);
    expect(text).not.toContain("<");
    expect(text).not.toContain("&");
    expect(JSON.parse(text)).toEqual(input);
  });
});
function draft(): LocalDraft {
  return {
    id: "199ef4d0-9957-4c43-a57a-fc767c09d52e",
    updatedAt: new Date().toISOString(),
    title: "My design kit",
    description: "An original design resource for creative work.",
    category: "templates",
    licenseNotes: "",
    files: [
      {
        id: "2a697edb-4ae7-4b8f-ae71-b98e78389f44",
        name: "design.pdf",
        type: "application/pdf",
        size: 3,
        blob: new Blob(["PDF"]),
        kind: "product",
      },
    ],
  };
}
describe("local draft validation", () => {
  it("accepts valid metadata and actual blobs", () => {
    expect(() => validateDraft(draft())).not.toThrow();
    expect(
      draftMetadataSchema.parse({ ...draft(), title: "  My design  " }).title,
    ).toBe("My design");
  });
  it("requires product files and checks actual stored size", () => {
    const d = draft();
    d.files = [];
    expect(() => validateDraft(d)).toThrow(/at least one/);
    const mismatch = draft();
    mismatch.files[0].size = 2;
    expect(() => validateDraft(mismatch)).toThrow(/invalid/);
  });
  it("never accepts active SVG or HTML as design previews", () => {
    expect(
      fileIssue({ name: "x.svg", type: "image/svg+xml", size: 20 }, "preview"),
    ).toContain("not rendered");
    expect(
      fileIssue({ name: "x.png", type: "text/html", size: 20 }, "preview"),
    ).toContain("not rendered");
    expect(
      fileIssue({ name: "x.png", type: "image/png", size: 20 }, "preview"),
    ).toBeNull();
  });
  it("bounds file size, aggregate size, count and types", () => {
    expect(
      fileIssue({ name: "x.zip", size: 0, type: "" }, "product"),
    ).toContain("empty");
    expect(
      fileIssue(
        { name: "x.zip", size: MAX_FILE_BYTES + 1, type: "" },
        "product",
      ),
    ).toContain("25 MB");
    expect(
      fileIssue({ name: "x.exe", size: 10, type: "" }, "product"),
    ).toContain("not supported");
    expect(
      attachmentIssue(Array.from({ length: 13 }, () => ({ size: 1 }))),
    ).toContain("12");
    expect(attachmentIssue([{ size: MAX_DRAFT_BYTES + 1 }])).toContain("50 MB");
  });
  it("rejects corrupted dates, file kinds and metadata", () => {
    const d = draft();
    d.updatedAt = "bad";
    expect(() => validateDraft(d)).toThrow();
    expect(
      draftMetadataSchema.safeParse({ ...draft(), category: "../private" })
        .success,
    ).toBe(false);
    expect(
      draftMetadataSchema.safeParse({ ...draft(), description: "short" })
        .success,
    ).toBe(false);
  });
});
