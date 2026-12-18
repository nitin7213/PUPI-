"use client";

import { useState } from "react";
import { markPayoutPaid, saveCreatorCodes, saveProgram, setCollabStatus, type CreatorCodeRow } from "@/app/admin/actions";
import type { ProgramSettings } from "@/lib/settings/types";
import { areaCls, Card, Field, inputCls, primaryBtn, smallBtn, Status, Toggle, useSave } from "./ui";

const inr = (n: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);
const day = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

export function ProgramSettingsCard({ initial }: { initial: ProgramSettings }) {
  const [p, setP] = useState(initial);
  const save = useSave();
  const copy = (patch: Partial<ProgramSettings["copy"]>) => setP({ ...p, copy: { ...p.copy, ...patch } });
  const step = (i: number, patch: Partial<ProgramSettings["copy"]["steps"][number]>) =>
    copy({ steps: p.copy.steps.map((s, j) => (j === i ? { ...s, ...patch } : s)) });
  return (
    <Card title="Program settings" description="Shown on the Creator program page (/creators) and in each creator's account. The buyer's discount applies to every creator's code.">
      <div className="space-y-4">
        <Toggle checked={p.enabled} onChange={(v) => setP({ ...p, enabled: v })} label="Open to new creators" hint="Off: the page says it isn't open; existing codes keep working." />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Buyer's discount with a creator's code (%)">
            <input className={inputCls} type="number" min={1} max={50} value={p.buyerPercent} onChange={(e) => setP({ ...p, buyerPercent: Number(e.target.value) })} />
          </Field>
          <Field label="Creator's commission for new creators (%)" hint="Change it per creator below.">
            <input className={inputCls} type="number" min={1} max={50} value={p.commissionPercent} onChange={(e) => setP({ ...p, commissionPercent: Number(e.target.value) })} />
          </Field>
          <Field label="Minimum payout (₹)" hint="Creators can ask to take out their earnings once they reach this.">
            <input className={inputCls} type="number" min={0} value={p.minPayout} onChange={(e) => setP({ ...p, minPayout: Number(e.target.value) })} />
          </Field>
        </div>
        <details className="rounded-2xl p-4 ring-1 ring-[color-mix(in_srgb,var(--color-ink)_10%,transparent)]">
          <summary className="cursor-pointer font-semibold">Page wording</summary>
          <p className="mt-2 text-sm text-ink/65">
            Write {"{buyer}"}, {"{commission}"} or {"{min}"} to show the numbers above, so the page stays right when you change them.
          </p>
          <div className="mt-4 grid gap-4">
            <Field label="Heading">
              <input className={inputCls} value={p.copy.heading} onChange={(e) => copy({ heading: e.target.value })} />
            </Field>
            <Field label="Intro">
              <textarea className={areaCls} value={p.copy.intro} onChange={(e) => copy({ intro: e.target.value })} />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              {p.copy.steps.map((s, i) => (
                <fieldset key={i} className="space-y-2 rounded-xl p-3 ring-1 ring-[color-mix(in_srgb,var(--color-ink)_8%,transparent)]">
                  <legend className="px-1 text-sm font-semibold">Step {i + 1}</legend>
                  <input className={inputCls} aria-label={`Step ${i + 1} title`} value={s.title} onChange={(e) => step(i, { title: e.target.value })} />
                  <textarea className={areaCls} aria-label={`Step ${i + 1} text`} value={s.text} onChange={(e) => step(i, { text: e.target.value })} />
                </fieldset>
              ))}
            </div>
            <Field label="Note under the steps">
              <textarea className={areaCls} value={p.copy.payoutNote} onChange={(e) => copy({ payoutNote: e.target.value })} />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Creator code box: heading">
                <input className={inputCls} value={p.copy.codeHeading} onChange={(e) => copy({ codeHeading: e.target.value })} />
              </Field>
              <Field label="Collab box: heading">
                <input className={inputCls} value={p.copy.collabHeading} onChange={(e) => copy({ collabHeading: e.target.value })} />
              </Field>
              <Field label="Creator code box: text">
                <textarea className={areaCls} value={p.copy.codeText} onChange={(e) => copy({ codeText: e.target.value })} />
              </Field>
              <Field label="Collab box: text">
                <textarea className={areaCls} value={p.copy.collabText} onChange={(e) => copy({ collabText: e.target.value })} />
              </Field>
            </div>
          </div>
        </details>
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" className={primaryBtn} disabled={save.busy} onClick={() => save.run(() => saveProgram(p))}>
            Save
          </button>
          <Status state={save.state} />
        </div>
      </div>
    </Card>
  );
}

export type CodeView = {
  email: string;
  name: string;
  handle: string;
  code: string;
  commission: number;
  upi: string;
  status: "active" | "paused";
  joinedAt: string;
  paid: number;
  payoutRequest?: { amount: number; at: string };
  stats: { orders: number; sales: number } | null;
};

export function CreatorCodes({ initial, live }: { initial: CodeView[]; live: boolean }) {
  const [rows, setRows] = useState(initial.map((r) => ({ ...r, remove: false })));
  const save = useSave();
  const payout = useSave();
  const set = (i: number, patch: Partial<(typeof rows)[number]>) => setRows(rows.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  return (
    <Card
      title={`Creators with a code: ${initial.length}`}
      description={live ? "Orders and sales come from Shopify orders that used each code." : "Orders and sales show here once Shopify is connected and orders come in."}
    >
      {rows.length === 0 ? (
        <p className="text-sm text-ink/70">No creators yet. They join at /creators.</p>
      ) : (
        <div className="space-y-3">
          {rows.map((r, i) => {
            const earned = r.stats ? Math.round((r.stats.sales * r.commission) / 100) : null;
            return (
              <div key={r.email} className={`rounded-2xl p-4 ring-1 ring-[color-mix(in_srgb,var(--color-ink)_10%,transparent)] ${r.remove ? "opacity-50" : ""}`}>
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="font-semibold">
                    {r.name} <span className="font-normal text-ink/60">{r.handle}</span>
                  </p>
                  <p className="text-lg font-extrabold tracking-wide">{r.code}</p>
                </div>
                <p className="mt-0.5 text-sm text-ink/65">
                  <a href={`mailto:${r.email}`} className="underline underline-offset-4">{r.email}</a> · joined {day(r.joinedAt)}
                  {r.upi && <> · UPI {r.upi}</>}
                </p>
                {r.payoutRequest && (
                  <div className="mt-3 flex flex-wrap items-center gap-3 rounded-xl bg-blush px-3 py-2 text-sm">
                    <span>
                      <strong>Payout requested:</strong> {inr(r.payoutRequest.amount)} on {day(r.payoutRequest.at)}
                      {r.upi ? ` to UPI ${r.upi}` : " (no UPI ID yet: ask them)"}
                    </span>
                    <button
                      type="button"
                      className={smallBtn}
                      onClick={async () => {
                        const res = await payout.run(() => markPayoutPaid(r.email));
                        if (res.ok) set(i, { paid: r.paid + r.payoutRequest!.amount, payoutRequest: undefined });
                      }}
                    >
                      Mark as paid
                    </button>
                  </div>
                )}
                <dl className="mt-3 grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
                  {[
                    ["Orders", r.stats ? String(r.stats.orders) : "–"],
                    ["Sales", r.stats ? inr(r.stats.sales) : "–"],
                    ["Earned", earned !== null ? inr(earned) : "–"],
                    ["Still to pay", earned !== null ? inr(Math.max(0, earned - r.paid)) : "–"],
                  ].map(([k, v]) => (
                    <div key={k} className="rounded-xl bg-[color-mix(in_srgb,var(--color-ink)_4%,transparent)] px-3 py-2">
                      <dt className="text-ink/60">{k}</dt>
                      <dd className="font-bold tabular-nums">{v}</dd>
                    </div>
                  ))}
                </dl>
                <div className="mt-3 grid items-end gap-3 sm:grid-cols-[8rem_10rem_1fr_auto]">
                  <Field label="Commission %">
                    <input className={inputCls} type="number" min={1} max={50} value={r.commission} onChange={(e) => set(i, { commission: Number(e.target.value) })} />
                  </Field>
                  <Field label="Paid so far (₹)">
                    <input className={inputCls} type="number" min={0} value={r.paid} onChange={(e) => set(i, { paid: Number(e.target.value) })} />
                  </Field>
                  <Toggle checked={r.status === "active"} onChange={(v) => set(i, { status: v ? "active" : "paused" })} label="Code works" hint="Off pauses their code." />
                  <button type="button" className={smallBtn} onClick={() => set(i, { remove: !r.remove })}>
                    {r.remove ? "Keep" : "Remove"}
                  </button>
                </div>
              </div>
            );
          })}
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              className={primaryBtn}
              disabled={save.busy}
              onClick={() => save.run(() => saveCreatorCodes(rows.map(({ email, commission, status, paid, remove }): CreatorCodeRow => ({ email, commission, status, paid, remove }))))}
            >
              Save
            </button>
            <Status state={save.state} />
            <Status state={payout.state} />
          </div>
        </div>
      )}
    </Card>
  );
}

export type CollabView = { id: string; email: string; name: string; handle: string; followers: string; phone: string; message: string; createdAt: string; status: "new" | "contacted" | "closed" };

export function CollabRequests({ initial }: { initial: CollabView[] }) {
  const [list, setList] = useState(initial);
  const save = useSave();
  return (
    <Card title={`Collab requests: ${initial.filter((c) => c.status === "new").length} new`} description="Bigger creators who want a partnership. Reach out, then mark them.">
      {list.length === 0 ? (
        <p className="text-sm text-ink/70">None yet.</p>
      ) : (
        <ul className="space-y-3">
          {list.map((c) => (
            <li key={c.id} className="rounded-2xl p-4 ring-1 ring-[color-mix(in_srgb,var(--color-ink)_10%,transparent)]">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="font-semibold">
                  {c.handle} <span className="font-normal text-ink/60">· {c.followers} followers</span>
                </p>
                <select
                  className={`${inputCls} h-9 w-auto`}
                  value={c.status}
                  aria-label={`Status for ${c.handle}`}
                  onChange={(e) => {
                    const status = e.target.value as CollabView["status"];
                    setList(list.map((x) => (x.id === c.id ? { ...x, status } : x)));
                    save.run(() => setCollabStatus(c.id, status));
                  }}
                >
                  <option value="new">New</option>
                  <option value="contacted">Contacted</option>
                  <option value="closed">Closed</option>
                </select>
              </div>
              <p className="mt-1 text-sm text-ink/70">
                {c.name} · <a href={`mailto:${c.email}`} className="underline underline-offset-4">{c.email}</a>
                {c.phone && <> · <a href={`tel:${c.phone.replace(/\s/g, "")}`} className="underline underline-offset-4">{c.phone}</a></>} · {day(c.createdAt)}
              </p>
              {c.message && <p className="mt-2 text-sm leading-relaxed">{c.message}</p>}
            </li>
          ))}
        </ul>
      )}
      <div className="mt-3">
        <Status state={save.state} />
      </div>
    </Card>
  );
}
