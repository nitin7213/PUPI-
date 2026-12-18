"use client";

import { useState } from "react";
import { couponToBanner, saveCoupons } from "@/app/admin/actions";
import type { Coupon } from "@/lib/settings/types";
import { couponLabel, couponLive } from "@/lib/coupons";
import { Card, Field, inputCls, SaveBar, smallBtn, Toggle, useSave } from "./ui";

const blank = (): Coupon => ({ code: "", kind: "percent", value: 10, active: true, minTotal: 0, ends: "" });

export function CouponsEditor({ initial, shopify }: { initial: Coupon[]; shopify: boolean }) {
  const [items, setItems] = useState(initial);
  const save = useSave();
  const set = (i: number, patch: Partial<Coupon>) => setItems(items.map((c, j) => (j === i ? { ...c, ...patch } : c)));

  return (
    <div className="space-y-6">
      {items.length === 0 && (
        <Card title="No coupons yet">
          <p className="text-sm text-ink/70">Add one below, then publish.</p>
        </Card>
      )}
      {items.map((c, i) => {
        const status = !c.active ? "Off" : couponLive(c) ? "Working" : "Ended";
        return (
          <Card
            key={i}
            title={c.code ? `${c.code} · ${couponLabel(c)}` : `Coupon ${i + 1}`}
            description={`Status: ${status}${c.creator ? ` · a creator's code (${c.creator})` : ""}`}
            actions={
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  className={smallBtn}
                  disabled={!c.code || save.busy}
                  onClick={async () => {
                    set(i, { active: true });
                    await save.run(() => couponToBanner(items, c.code));
                  }}
                >
                  Show in banner
                </button>
                <button type="button" className={smallBtn} onClick={() => setItems(items.filter((_, j) => j !== i))} aria-label={`Remove coupon ${c.code || i + 1}`}>
                  Remove
                </button>
              </div>
            }
          >
            <div className="space-y-4">
              <Toggle checked={c.active} onChange={(v) => set(i, { active: v })} label="Works in the cart" />
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Code" hint="What shoppers type, e.g. PUPI10. Letters, numbers, - and _.">
                  <input className={`${inputCls} uppercase`} value={c.code} maxLength={30} onChange={(e) => set(i, { code: e.target.value.toUpperCase().replace(/\s/g, "") })} />
                </Field>
                <fieldset>
                  <legend className="mb-1.5 text-sm font-semibold">Discount</legend>
                  <div className="flex gap-2">
                    <select className={`${inputCls} w-36`} value={c.kind} onChange={(e) => set(i, { kind: e.target.value as Coupon["kind"] })} aria-label="Type of discount">
                      <option value="percent">% off</option>
                      <option value="amount">₹ off</option>
                    </select>
                    <input className={inputCls} type="number" min={1} max={c.kind === "percent" ? 90 : 100000} value={c.value} onChange={(e) => set(i, { value: Number(e.target.value) })} aria-label={c.kind === "percent" ? "Percent off" : "Rupees off"} />
                  </div>
                </fieldset>
                <Field label="Minimum order (₹, optional)" hint="0 means any order.">
                  <input className={inputCls} type="number" min={0} value={c.minTotal} onChange={(e) => set(i, { minTotal: Number(e.target.value) })} />
                </Field>
                <Field label="Last day (optional)" hint="Leave empty to keep it running.">
                  <input className={inputCls} type="date" value={c.ends} onChange={(e) => set(i, { ends: e.target.value })} />
                </Field>
              </div>
            </div>
          </Card>
        );
      })}

      <button type="button" className={smallBtn} disabled={items.length >= 50} onClick={() => setItems([...items, blank()])}>
        Add a coupon
      </button>

      <SaveBar
        state={save.state}
        label={shopify ? "Publish (and update Shopify)" : "Publish"}
        onSave={() => save.run(() => saveCoupons(items))}
      />
    </div>
  );
}
