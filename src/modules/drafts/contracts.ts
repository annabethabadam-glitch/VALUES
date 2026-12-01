import { z } from "zod";
export const MAX_FILE_BYTES = 25 * 1024 * 1024;
export const MAX_DRAFT_BYTES = 50 * 1024 * 1024;
export const MAX_DRAFT_FILES = 12;
export const draftMetadataSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, "Add a title with at least 3 characters.")
    .max(120),
  description: z
    .string()
    .trim()
    .min(30, "Describe your product in at least 30 characters.")
    .max(5000),
  category: z
    .string()
    .regex(/^[a-z0-9-]+$/, "Choose a category.")
    .max(80),
  licenseNotes: z.string().trim().max(1000).default(""),
});
export type DraftMetadata = z.infer<typeof draftMetadataSchema>;
export type DraftFile = {
  id: string;
  name: string;
  type: string;
  size: number;
  blob: Blob;
  kind: "product" | "preview";
};
export type LocalDraft = DraftMetadata & {
  id: string;
  updatedAt: string;
  files: DraftFile[];
};
const PRODUCT_EXTENSIONS = new Set([
  "pdf",
  "zip",
  "fig",
  "psd",
  "ai",
  "eps",
  "svg",
  "png",
  "jpg",
  "jpeg",
  "webp",
  "otf",
  "ttf",
  "woff",
  "woff2",
  "pptx",
  "docx",
  "xlsx",
  "txt",
  "mp3",
  "wav",
  "mp4",
  "mov",
  "blend",
  "glb",
  "obj",
]);
export function fileIssue(
  file: { name: string; size: number; type: string },
  kind: DraftFile["kind"],
): string | null {
  if (!file.size) return `${file.name}: empty files cannot be attached.`;
  if (file.size > MAX_FILE_BYTES)
    return `${file.name}: each file must be 25 MB or smaller.`;
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  if (
    kind === "preview" &&
    (!["png", "jpg", "jpeg", "webp"].includes(ext) ||
      !["image/png", "image/jpeg", "image/webp"].includes(file.type))
  )
    return `${file.name}: use a PNG, JPG or WebP image for previews. SVG and HTML previews are not rendered.`;
  if (kind === "product" && !PRODUCT_EXTENSIONS.has(ext))
    return `${file.name}: this file format is not supported for local drafts.`;
  return null;
}
export function attachmentIssue(files: { size: number }[]): string | null {
  if (files.length > MAX_DRAFT_FILES)
    return "Attach at most 12 files and previews in one draft.";
  if (files.reduce((sum, file) => sum + file.size, 0) > MAX_DRAFT_BYTES)
    return "Keep the combined draft size below 50 MB.";
  return null;
}
export function validateDraft(draft: LocalDraft): void {
  draftMetadataSchema.parse(draft);
  z.uuid().parse(draft.id);
  z.iso.datetime().parse(draft.updatedAt);
  if (!draft.files.some((file) => file.kind === "product"))
    throw new Error("Attach at least one product file.");
  const totalIssue = attachmentIssue(draft.files);
  if (totalIssue) throw new Error(totalIssue);
  for (const file of draft.files) {
    z.object({
      id: z.uuid(),
      name: z.string().min(1).max(255),
      kind: z.enum(["product", "preview"]),
      type: z.string().max(255),
      size: z.number().int().positive(),
    }).parse(file);
    if (!(file.blob instanceof Blob) || file.blob.size !== file.size)
      throw new Error(
        "A stored attachment is invalid. Reattach the original file.",
      );
    const issue = fileIssue(file, file.kind);
    if (issue) throw new Error(issue);
  }
}
