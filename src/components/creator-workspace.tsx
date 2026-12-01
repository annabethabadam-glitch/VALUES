"use client";
import { useEffect, useRef, useState } from "react";
import {
  UploadCloud,
  ImagePlus,
  File,
  X,
  ShieldCheck,
  HardDrive,
  ArrowUpRight,
  FolderOpen,
  Save,
  Trash2,
  LockKeyhole,
  Check,
  Plus,
} from "lucide-react";
import type { CategoryDto } from "@/modules/catalog/contracts";
import {
  fileIssue,
  attachmentIssue,
  draftMetadataSchema,
  type DraftFile,
  type LocalDraft,
} from "@/modules/drafts/contracts";
import {
  saveLocalDraft,
  listLocalDrafts,
  deleteLocalDraft,
} from "@/modules/drafts/storage";
function sizeLabel(size: number) {
  return size < 1024 * 1024
    ? `${Math.ceil(size / 1024)} KB`
    : `${(size / (1024 * 1024)).toFixed(1)} MB`;
}
function PreviewCanvas({ file }: { file: DraftFile }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let disposed = false;
    createImageBitmap(file.blob)
      .then((bitmap) => {
        const canvas = ref.current;
        if (canvas && !disposed) {
          const ctx = canvas.getContext("2d");
          if (ctx) {
            const scale = Math.max(320 / bitmap.width, 220 / bitmap.height);
            ctx.clearRect(0, 0, 320, 220);
            ctx.drawImage(
              bitmap,
              (320 - bitmap.width * scale) / 2,
              (220 - bitmap.height * scale) / 2,
              bitmap.width * scale,
              bitmap.height * scale,
            );
          }
        }
        bitmap.close();
      })
      .catch(() => {
        const ctx = ref.current?.getContext("2d");
        if (ctx && !disposed) {
          ctx.fillStyle = "#626b75";
          ctx.font = "16px sans-serif";
          ctx.fillText("Image preview unavailable", 20, 110);
        }
      });
    return () => {
      disposed = true;
    };
  }, [file]);
  return (
    <canvas
      ref={ref}
      width={320}
      height={220}
      role="img"
      aria-label={`Local preview: ${file.name}`}
    />
  );
}
export function CreatorWorkspace({
  categories,
}: {
  categories: CategoryDto[];
}) {
  const form = useRef<HTMLFormElement>(null);
  const [files, setFiles] = useState<DraftFile[]>([]);
  const [drafts, setDrafts] = useState<LocalDraft[]>([]);
  const [id, setId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  useEffect(() => {
    let active = true;
    listLocalDrafts()
      .then((result) => {
        if (active) setDrafts(result);
      })
      .catch((e) => {
        if (active)
          setError(
            e instanceof Error ? e.message : "Drafts could not be loaded.",
          );
      });
    return () => {
      active = false;
    };
  }, []);
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  function addFiles(selected: FileList | null, kind: DraftFile["kind"]) {
    if (!selected) return;
    const additions: DraftFile[] = [];
    const issues: string[] = [];
    for (const f of Array.from(selected)) {
      const issue = fileIssue(f, kind);
      if (issue) {
        issues.push(issue);
        continue;
      }
      if (
        files.some(
          (existing) =>
            existing.name === f.name &&
            existing.size === f.size &&
            existing.kind === kind,
        )
      )
        continue;
      additions.push({
        id: crypto.randomUUID(),
        name: f.name,
        type: f.type,
        size: f.size,
        blob: f,
        kind,
      });
    }
    const combined = [...files, ...additions];
    const total = attachmentIssue(combined);
    if (total) {
      setError(total);
      return;
    }
    setFiles(combined);
    setDirty(true);
    setNotice("");
    setError(issues.join(" "));
  }
  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice("");
    const values = new FormData(event.currentTarget);
    const metadata = draftMetadataSchema.safeParse(Object.fromEntries(values));
    if (!metadata.success) {
      setError(metadata.error.issues[0].message);
      return;
    }
    if (!categories.some((c) => c.slug === metadata.data.category)) {
      setError("Choose an available category.");
      return;
    }
    const draft: LocalDraft = {
      ...metadata.data,
      id: id ?? crypto.randomUUID(),
      updatedAt: new Date().toISOString(),
      files,
    };
    setBusy(true);
    try {
      await saveLocalDraft(draft);
      setId(draft.id);
      setDrafts(await listLocalDrafts());
      setDirty(false);
      setNotice(
        "Draft and attached files saved on this device. Nothing has been uploaded or published.",
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Draft could not be saved.");
    } finally {
      setBusy(false);
    }
  }
  function restore(draft: LocalDraft) {
    if (
      dirty &&
      !window.confirm("Discard unsaved changes and open this draft?")
    )
      return;
    setId(draft.id);
    setFiles(draft.files);
    setDirty(false);
    setError("");
    setNotice("Local draft restored. Files are still on this device only.");
    for (const [name, value] of Object.entries(draft)) {
      const input = form.current?.elements.namedItem(name);
      if (
        input instanceof HTMLInputElement ||
        input instanceof HTMLTextAreaElement ||
        input instanceof HTMLSelectElement
      )
        input.value = String(value);
    }
  }
  function newDraft() {
    if (
      dirty &&
      !window.confirm("Discard unsaved changes and start a new draft?")
    )
      return;
    form.current?.reset();
    setId(null);
    setFiles([]);
    setDirty(false);
    setNotice("");
    setError("");
  }
  async function removeDraft(draftId: string) {
    setBusy(true);
    try {
      await deleteLocalDraft(draftId);
      setDrafts(await listLocalDrafts());
      if (id === draftId) {
        form.current?.reset();
        setId(null);
        setFiles([]);
        setDirty(false);
      }
      setConfirmDelete(null);
      setNotice(
        "Local draft deleted. Your original device files are unchanged.",
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Draft could not be deleted.");
    } finally {
      setBusy(false);
    }
  }
  const products = files.filter((f) => f.kind === "product");
  const previews = files.filter((f) => f.kind === "preview");
  return (
    <div className="creator-workspace">
      <form
        ref={form}
        inert={busy}
        onSubmit={save}
        onChange={() => {
          setDirty(true);
          setNotice("");
        }}
        className="draft-form"
      >
        <div className="workspace-title">
          <div>
            <span className="eyebrow">CREATOR WORKSPACE · LOCAL DRAFT</span>
            <h2>
              {id
                ? "A little closer to ready."
                : "Bring your next idea to life."}
            </h2>
          </div>
          <span className="draft-state">
            <span />
            {dirty
              ? "Unsaved changes"
              : id
                ? "Saved on device"
                : "Not published"}
          </span>
        </div>
        <div className="privacy-callout">
          <HardDrive size={20} />
          <p>
            <strong>Your files stay yours.</strong> Files attached here stay in
            your browser. Saving uses this device’s IndexedDB — not VALUES cloud
            storage. There is no public upload, malware scan or publication in
            this phase.
          </p>
        </div>
        <section className="workspace-section">
          <div className="step-heading">
            <span>01</span>
            <div>
              <h3>Add your product files</h3>
              <p>
                Select or drop your actual digital files. Up to 25 MB each, 50
                MB combined, 12 files total.
              </p>
            </div>
          </div>
          <label
            className="file-drop-zone"
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => {
              event.preventDefault();
              addFiles(event.dataTransfer.files, "product");
            }}
          >
            <UploadCloud size={32} strokeWidth={1.3} />
            <strong>Drop your digital product here</strong>
            <span>PDF, ZIP, Figma, PSD, fonts, audio, 3D files and more</span>
            <span className="file-picker-label">
              Browse product files <ArrowUpRight size={14} />
            </span>
            <input
              type="file"
              multiple
              aria-label="Choose digital product files"
              accept=".pdf,.zip,.fig,.psd,.ai,.eps,.svg,.png,.jpg,.jpeg,.webp,.otf,.ttf,.woff,.woff2,.pptx,.docx,.xlsx,.txt,.mp3,.wav,.mp4,.mov,.blend,.glb,.obj"
              onChange={(event) => {
                addFiles(event.target.files, "product");
                event.target.value = "";
              }}
            />
          </label>
          <div className="attachment-list">
            {products.map((file) => (
              <div key={file.id}>
                <File size={20} />
                <span>
                  <strong>{file.name}</strong>
                  <small>{sizeLabel(file.size)} · On this device</small>
                </span>
                <button
                  type="button"
                  aria-label={`Remove ${file.name}`}
                  className="icon-link"
                  onClick={() => {
                    setFiles((current) =>
                      current.filter((f) => f.id !== file.id),
                    );
                    setDirty(true);
                  }}
                >
                  <X size={17} />
                </button>
              </div>
            ))}
          </div>
        </section>
        <section className="workspace-section">
          <div className="step-heading">
            <span>02</span>
            <div>
              <h3>Give your design a first impression</h3>
              <p>
                Optional PNG, JPG or WebP previews. These images are never made
                public.
              </p>
            </div>
          </div>
          <label
            className="preview-drop"
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => {
              event.preventDefault();
              addFiles(event.dataTransfer.files, "preview");
            }}
          >
            <ImagePlus size={25} />
            <span>Add design previews</span>
            <input
              type="file"
              multiple
              aria-label="Choose design preview images"
              accept="image/png,image/jpeg,image/webp"
              onChange={(event) => {
                addFiles(event.target.files, "preview");
                event.target.value = "";
              }}
            />
          </label>
          <div className="local-preview-grid">
            {previews.map((file) => (
              <div key={file.id}>
                <PreviewCanvas file={file} />
                <div>
                  <span>{file.name}</span>
                  <button
                    type="button"
                    className="icon-link"
                    aria-label={`Remove ${file.name}`}
                    onClick={() => {
                      setFiles((current) =>
                        current.filter((f) => f.id !== file.id),
                      );
                      setDirty(true);
                    }}
                  >
                    <X size={15} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
        <section className="workspace-section">
          <div className="step-heading">
            <span>03</span>
            <div>
              <h3>Tell the story behind your resource</h3>
              <p>
                A useful title, a clear category, and the details that matter.
              </p>
            </div>
          </div>
          <div className="draft-fields">
            <label>
              Product title
              <input
                name="title"
                placeholder="e.g. Sunday — Social media template kit"
                required
                minLength={3}
                maxLength={120}
              />
            </label>
            <label>
              Category
              <select name="category" required defaultValue="">
                <option value="" disabled>
                  Choose a creative category
                </option>
                {categories.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="full-width">
              Description
              <textarea
                name="description"
                placeholder="What’s included? Who is it for? What software will someone need?"
                required
                minLength={30}
                maxLength={5000}
                rows={5}
              />
            </label>
            <label className="full-width">
              License & compatibility notes <span>(optional)</span>
              <textarea
                name="licenseNotes"
                maxLength={1000}
                rows={3}
                placeholder="Record usage rights, required software and anything a buyer should know."
              />
            </label>
          </div>
        </section>
        {error && (
          <div className="workspace-error" role="alert">
            {error}
          </div>
        )}
        {notice && (
          <div className="workspace-success" role="status">
            <Check size={18} />
            {notice}
          </div>
        )}
        <div className="draft-actions">
          <button
            type="submit"
            className="button button-primary"
            disabled={busy || !categories.length}
          >
            <Save size={16} />
            {busy ? "Saving…" : "Save draft on this device"}
          </button>
          <button
            type="button"
            className="button button-ghost"
            onClick={newDraft}
            disabled={busy}
          >
            <Plus size={15} />
            New draft
          </button>
        </div>
        <p className="storage-footnote">
          Browser storage can be cleared or evicted. Keep your original files.
          Shared devices can expose local drafts to other users of this browser.
        </p>
      </form>
      <aside className="workspace-sidebar">
        <section className="glass-panel">
          <span className="eyebrow">A LITTLE CLARITY</span>
          <h3>
            From first idea
            <br />
            to ready to share.
          </h3>
          <ul className="upload-checklist">
            <li>
              <Check size={16} />
              Prepare files & previews
            </li>
            <li>
              <Check size={16} />
              Choose a product category
            </li>
            <li>
              <HardDrive size={16} />
              Save a private local draft
            </li>
            <li className="upcoming">
              <LockKeyhole size={15} />
              Seller applications · upcoming
            </li>
            <li className="upcoming">
              <LockKeyhole size={15} />
              Private cloud upload · upcoming
            </li>
            <li className="upcoming">
              <LockKeyhole size={15} />
              Review & publish · upcoming
            </li>
          </ul>
          <div className="workspace-tip">
            <ShieldCheck size={21} />
            <p>
              Only upload content you have the right to distribute. Local file
              checks are not malware scanning.
            </p>
          </div>
        </section>
        <section className="glass-panel local-drafts">
          <div className="draft-list-heading">
            <FolderOpen size={19} />
            <h3>On this device</h3>
            <span>{drafts.length}</span>
          </div>
          {!drafts.length ? (
            <p>
              Your saved drafts will appear here. Nothing is saved until you
              choose “Save draft”.
            </p>
          ) : (
            drafts.map((draft) => (
              <div className="saved-draft" key={draft.id}>
                <button
                  type="button"
                  onClick={() => restore(draft)}
                  className="saved-draft-open"
                  disabled={busy}
                >
                  <strong>{draft.title}</strong>
                  <span>
                    {draft.files.length} attachments ·{" "}
                    {new Date(draft.updatedAt).toLocaleDateString()}
                  </span>
                </button>
                {confirmDelete === draft.id ? (
                  <div className="delete-confirm">
                    <p>Delete this local draft and its browser copies?</p>
                    <button
                      type="button"
                      onClick={() => removeDraft(draft.id)}
                      disabled={busy}
                    >
                      Delete draft
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(null)}
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    className="icon-link"
                    aria-label={`Delete draft ${draft.title}`}
                    onClick={() => setConfirmDelete(draft.id)}
                    disabled={busy}
                  >
                    <Trash2 size={15} />
                  </button>
                )}
              </div>
            ))
          )}
        </section>
      </aside>
    </div>
  );
}
