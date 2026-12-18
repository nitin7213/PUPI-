"use client";

import { useState } from "react";
import { completeUpload, saveCreators, startUpload } from "@/app/admin/actions";
import type { Creator } from "@/lib/settings/types";
import { Card, Field, inputCls, move, RowControls, SaveBar, smallBtn, useSave } from "./ui";

/** Upload a file to Shopify Files (or this server, without Shopify) and get back its address. */
async function upload(file: File, alt: string): Promise<{ url: string; poster?: string }> {
  const target = await startUpload({ filename: file.name, mimeType: file.type, size: file.size });
  if (!target.ok) throw new Error(target.message);
  if (target.mode === "local") {
    const body = new FormData();
    body.append("file", file);
    const res = await fetch("/admin/upload", { method: "POST", body });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error ?? "Upload failed.");
    return { url: json.url };
  }
  const body = new FormData();
  for (const p of target.parameters) body.append(p.name, p.value);
  body.append("file", file);
  const res = await fetch(target.url, { method: "POST", body });
  if (!res.ok) throw new Error("The upload to Shopify failed. Try again.");
  const done = await completeUpload(target.resourceUrl, target.resource, alt);
  if (!done.ok) throw new Error(done.message);
  return { url: done.url, poster: done.poster };
}

function MediaField({ creator, onChange }: { creator: Creator; onChange: (c: Creator) => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const m = creator.media;
  const kind = m.type;
  const alt = m.type === "instagram" ? "" : m.alt;
  return (
    <div className="space-y-3 sm:col-span-2">
      <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Media type">
        {(
          [
            ["instagram", "Instagram link"],
            ["image", "Photo"],
            ["video", "Video"],
          ] as const
        ).map(([k, label]) => (
          <button
            key={k}
            type="button"
            role="radio"
            aria-checked={kind === k}
            onClick={() =>
              onChange({ ...creator, media: k === "instagram" ? { type: "instagram", url: "" } : k === "video" ? { type: "video", src: "", alt } : { type: "image", src: "", alt } })
            }
            className={`${smallBtn} ${kind === k ? "bg-ink text-cream hover:bg-ink" : ""}`}
          >
            {label}
          </button>
        ))}
      </div>
      {m.type === "instagram" ? (
        <Field label="Instagram post or reel link" hint="For example https://www.instagram.com/reel/AbC123/">
          <input className={inputCls} value={m.url} onChange={(e) => onChange({ ...creator, media: { type: "instagram", url: e.target.value } })} placeholder="https://www.instagram.com/reel/…" />
        </Field>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-3">
            {m.src && (m.type === "video" ? (
              <video src={m.src} poster={m.poster} muted className="h-28 w-24 rounded-xl object-cover" />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={m.src} alt="" className="h-28 w-24 rounded-xl object-cover" />
            ))}
            <label className={`${smallBtn} ${busy ? "pointer-events-none opacity-50" : ""}`}>
              {busy ? "Uploading…" : m.src ? "Replace file" : `Upload ${m.type === "video" ? "video" : "photo"}`}
              <input
                type="file"
                className="sr-only"
                accept={m.type === "video" ? "video/mp4,video/quicktime,video/webm" : "image/jpeg,image/png,image/webp,image/gif"}
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  e.target.value = "";
                  if (!file) return;
                  setBusy(true);
                  setError("");
                  try {
                    const r = await upload(file, m.alt);
                    onChange({ ...creator, media: m.type === "video" ? { type: "video", src: r.url, poster: r.poster, alt: m.alt } : { type: "image", src: r.url, alt: m.alt } });
                  } catch (err) {
                    setError(err instanceof Error ? err.message : "Upload failed.");
                  } finally {
                    setBusy(false);
                  }
                }}
              />
            </label>
          </div>
          {error && <p className="text-sm font-semibold text-[#B4233C]">{error}</p>}
          <Field label="Describe the photo or video" hint="Read out to people using screen readers.">
            <input className={inputCls} value={m.alt} onChange={(e) => onChange({ ...creator, media: { ...m, alt: e.target.value } })} />
          </Field>
        </>
      )}
    </div>
  );
}

export function CreatorsEditor({ initial, canUpload }: { initial: Creator[]; canUpload: boolean }) {
  const [list, setList] = useState<Creator[]>(initial);
  const save = useSave();
  const setAt = (i: number, c: Creator) => setList((l) => l.map((x, j) => (j === i ? c : x)));

  return (
    <div className="space-y-4">
      {!canUpload && (
        <p className="rounded-2xl bg-blush p-4 text-sm leading-relaxed">
          Photo and video uploads go to Shopify Files, so they need the Shopify admin key. Instagram links work now.
        </p>
      )}
      {list.length === 0 && <Card title="No creators yet" description="Add the first one below." />}
      {list.map((c, i) => (
        <Card
          key={i}
          title={c.name || `Creator ${i + 1}`}
          actions={<RowControls index={i} count={list.length} label={c.name || "creator"} onMove={(to) => setList(move(list, i, to))} onRemove={() => setList(list.filter((_, j) => j !== i))} />}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Name">
              <input className={inputCls} value={c.name} onChange={(e) => setAt(i, { ...c, name: e.target.value })} />
            </Field>
            <Field label="Handle" hint="For example @ananya">
              <input className={inputCls} value={c.handle} onChange={(e) => setAt(i, { ...c, handle: e.target.value })} />
            </Field>
            <Field label="Link to their profile or post (optional)">
              <input className={inputCls} value={c.url ?? ""} onChange={(e) => setAt(i, { ...c, url: e.target.value })} placeholder="https://" />
            </Field>
            <Field label="Caption (optional)">
              <input className={inputCls} value={c.caption ?? ""} onChange={(e) => setAt(i, { ...c, caption: e.target.value })} />
            </Field>
            <MediaField creator={c} onChange={(next) => setAt(i, next)} />
          </div>
        </Card>
      ))}
      <button type="button" className={smallBtn} onClick={() => setList([...list, { name: "", handle: "", media: { type: "instagram", url: "" } }])}>
        Add a creator
      </button>
      <SaveBar state={save.state} onSave={() => save.run(() => saveCreators(list))} />
    </div>
  );
}
