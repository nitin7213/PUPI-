"use client";

import { useState } from "react";
import { saveBanner } from "@/app/admin/actions";
import type { Announcement, Coupon } from "@/lib/settings/types";
import { couponLabel, couponLive } from "@/lib/coupons";
import { AnnouncementBar } from "@/components/AnnouncementBar";
import { Card, Field, inputCls, move, RowControls, SaveBar, smallBtn, Toggle, useSave } from "./ui";

const blank = (): Announcement => ({ id: Math.random().toString(36).slice(2, 10), text: "", code: "", link: "", active: true });

export function BannerEditor({ initial, coupons }: { initial: Announcement[]; coupons: Coupon[] }) {
  const [items, setItems] = useState(initial);
  const save = useSave();
  const set = (i: number, patch: Partial<Announcement>) => setItems(items.map((a, j) => (j === i ? { ...a, ...patch } : a)));
  const live = items.filter((a) => a.active && a.text.trim());

  return (
    <div className="space-y-6">
      <Card title="Preview" description={live.length ? "How the offer looks in the shop's header, in the middle of the top row. On phones it shows just the coupon." : "Nothing is switched on, so the shop shows no offer."}>
        <div className="flex justify-center rounded-2xl p-3 ring-1 ring-[color-mix(in_srgb,var(--color-ink)_12%,transparent)]">
          {live.length ? <AnnouncementBar key={JSON.stringify(live)} initial={live} preview /> : <p className="px-4 py-3 text-sm text-ink/60">No banner</p>}
        </div>
      </Card>

      {items.map((a, i) => (
        <Card key={a.id} title={`Message ${i + 1}`} actions={<RowControls index={i} count={items.length} label={`message ${i + 1}`} onMove={(to) => setItems(move(items, i, to))} onRemove={() => setItems(items.filter((_, j) => j !== i))} />}>
          <div className="space-y-4">
            <Toggle checked={a.active} onChange={(v) => set(i, { active: v })} label="Show on the shop" />
            <Field label="Message" hint="Short is best: one line on a phone is about 45 characters.">
              <input className={inputCls} value={a.text} maxLength={160} onChange={(e) => set(i, { text: e.target.value })} placeholder="Use coupon PUPI10 for 10% off your pack" />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field
                label="Coupon code (optional)"
                hint={(() => {
                  const c = coupons.find((x) => x.code === a.code.trim());
                  if (!a.code.trim()) return "Shows as a button shoppers tap to copy. Use a code from Admin → Coupons.";
                  if (!c) return `⚠ ${a.code} isn't in Admin → Coupons, so the cart won't accept it. Add it there.`;
                  if (!couponLive(c)) return `⚠ ${a.code} is switched off or ended in Admin → Coupons.`;
                  return `✓ Live coupon: ${couponLabel(c)}.`;
                })()}
              >
                <input className={`${inputCls} uppercase`} value={a.code} maxLength={30} onChange={(e) => set(i, { code: e.target.value.toUpperCase().replace(/\s/g, "") })} placeholder="PUPI10" />
              </Field>
              <Field label="Link (optional)" hint="Adds “See more”. A page here (/privacy) or a full https:// address.">
                <input className={inputCls} value={a.link} maxLength={300} onChange={(e) => set(i, { link: e.target.value.trim() })} placeholder="/" />
              </Field>
            </div>
          </div>
        </Card>
      ))}

      <button type="button" className={smallBtn} disabled={items.length >= 10} onClick={() => setItems([...items, blank()])}>
        Add a message
      </button>

      <SaveBar state={save.state} label="Publish" onSave={() => save.run(() => saveBanner(items))} />
    </div>
  );
}
