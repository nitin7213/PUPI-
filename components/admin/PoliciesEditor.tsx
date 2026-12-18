"use client";

import { useState } from "react";
import { savePolicy } from "@/app/admin/actions";
import { Markdown } from "@/lib/markdown";
import { areaCls, Card, SaveBar, smallBtn, Toggle, useSave } from "./ui";

type P = { slug: string; title: string; outline: string };

export function PoliciesEditor({ policies, bodies, canPush }: { policies: P[]; bodies: Record<string, string>; canPush: boolean }) {
  const [active, setActive] = useState(policies[0].slug);
  const [text, setText] = useState(bodies);
  const [preview, setPreview] = useState(false);
  const [push, setPush] = useState(canPush);
  const save = useSave();
  const policy = policies.find((p) => p.slug === active)!;
  const body = text[active] ?? "";

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Policies">
        {policies.map((p) => (
          <button
            key={p.slug}
            type="button"
            role="tab"
            aria-selected={p.slug === active}
            onClick={() => setActive(p.slug)}
            className={`${smallBtn} ${p.slug === active ? "bg-ink text-cream hover:bg-ink" : ""}`}
          >
            {p.title}
            {text[p.slug]?.trim() ? "" : " (empty)"}
          </button>
        ))}
      </div>

      <Card
        title={policy.title}
        description={
          <>
            Formatting: start a line with <code>## </code> for a heading, <code>- </code> for a list item; leave a blank
            line between paragraphs; <code>**bold**</code>; <code>[link text](https://…)</code>.
          </>
        }
        actions={
          <div className="flex gap-2">
            {!body.trim() && (
              <button type="button" className={smallBtn} onClick={() => setText({ ...text, [active]: policy.outline })}>
                Start from the outline
              </button>
            )}
            <button type="button" className={smallBtn} onClick={() => setPreview(!preview)}>
              {preview ? "Edit" : "Preview"}
            </button>
          </div>
        }
      >
        {preview ? (
          <div className="rounded-2xl bg-cream p-5 ring-1 ring-[color-mix(in_srgb,var(--color-ink)_10%,transparent)]">
            {body.trim() ? <Markdown source={body} /> : <p className="text-ink/60">Nothing written yet.</p>}
          </div>
        ) : (
          <textarea
            className={`${areaCls} min-h-[28rem] font-mono text-sm`}
            aria-label={`${policy.title} text`}
            value={body}
            onChange={(e) => setText({ ...text, [active]: e.target.value })}
          />
        )}
        {canPush && (
          <div className="mt-4">
            <Toggle checked={push} onChange={setPush} label="Also update this policy in Shopify" hint="Shopify shows its own copy at checkout." />
          </div>
        )}
      </Card>

      <SaveBar state={save.state} label={`Save ${policy.title}`} onSave={() => save.run(() => savePolicy(active, body, push))} />
    </div>
  );
}
