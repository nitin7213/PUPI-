"use client";

import { useMemo, useState } from "react";
import { savePack, syncPrices } from "@/app/admin/actions";
import { ShapeIcon } from "@/components/patch/ShapeIcon";
import { formatMoney } from "@/lib/format";
import type { CaseOption, ColourOption, PackSettings, SizeOption } from "@/lib/settings/types";
import { Card, Field, inputCls, move, RowControls, SaveBar, smallBtn, Status, Toggle, useSave } from "./ui";

const num = (v: string) => (v === "" ? 0 : Number(v));

export function PackEditor({ initial, canSyncShopify }: { initial: PackSettings; canSyncShopify: boolean }) {
  const [p, setP] = useState<PackSettings>(initial);
  const save = useSave();
  const sync = useSave();
  const set = (patch: Partial<PackSettings>) => setP((x) => ({ ...x, ...patch }));
  const setSize = (i: number, patch: Partial<SizeOption>) => set({ sizes: p.sizes.map((s, j) => (j === i ? { ...s, ...patch } : s)) });
  const setColour = (i: number, patch: Partial<ColourOption>) => set({ colours: p.colours.map((c, j) => (j === i ? { ...c, ...patch } : c)) });
  const setCase = (i: number, patch: Partial<CaseOption>) => set({ cases: p.cases.map((c, j) => (j === i ? { ...c, ...patch } : c)) });

  // The price of every pack size, worked out the same way the shop does.
  const table = useMemo(() => {
    const rows = [];
    for (let n = p.minStrips; n <= Math.min(p.maxStrips, 24); n++) {
      let off = 0;
      for (const d of p.pricing.discounts) if (n >= d.fromStrips) off = d.percentOff;
      const full = n * p.pricing.perStrip;
      rows.push({ n, off, full, price: Math.round(full * (1 - off / 100)) });
    }
    return rows;
  }, [p]);
  const rupees = (n: number) => formatMoney({ amount: String(n), currencyCode: "INR" });

  return (
    <div className="space-y-6">
      <Card title="Prices" description="A pack's price depends on how many strips it has. Bigger packs can get a bigger discount on the whole pack.">
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Price of one strip (₹)">
            <input className={inputCls} type="number" min={1} value={p.pricing.perStrip} onChange={(e) => set({ pricing: { ...p.pricing, perStrip: num(e.target.value) } })} />
          </Field>
          <Field label="Fewest strips in a pack">
            <input className={inputCls} type="number" min={1} max={p.maxStrips} value={p.minStrips} onChange={(e) => set({ minStrips: num(e.target.value) })} />
          </Field>
          <Field label="Most strips in a pack">
            <input className={inputCls} type="number" min={p.minStrips} max={24} value={p.maxStrips} onChange={(e) => set({ maxStrips: num(e.target.value) })} />
          </Field>
          <Field label="Patches on each strip">
            <input className={inputCls} type="number" min={1} value={p.patchesPerStrip} onChange={(e) => set({ patchesPerStrip: num(e.target.value) })} />
          </Field>
          <Field label="Patches on each sheet" hint="How many the case holds. 12 patches in sheets of 4 is 3 sheets a strip.">
            <input className={inputCls} type="number" min={1} max={p.patchesPerStrip} value={p.patchesPerSheet} onChange={(e) => set({ patchesPerSheet: num(e.target.value) })} />
          </Field>
        </div>

        <h3 className="mt-6 font-semibold">Pack discounts</h3>
        <ul className="mt-2 space-y-2">
          {p.pricing.discounts.map((d, i) => (
            <li key={i} className="flex flex-wrap items-center gap-2 text-sm">
              From
              <input
                className={`${inputCls} w-20`}
                type="number"
                min={1}
                aria-label="From this many strips"
                value={d.fromStrips}
                onChange={(e) => set({ pricing: { ...p.pricing, discounts: p.pricing.discounts.map((x, j) => (j === i ? { ...x, fromStrips: num(e.target.value) } : x)) } })}
              />
              strips, the pack is
              <input
                className={`${inputCls} w-20`}
                type="number"
                min={0}
                max={90}
                aria-label="Percent off"
                value={d.percentOff}
                onChange={(e) => set({ pricing: { ...p.pricing, discounts: p.pricing.discounts.map((x, j) => (j === i ? { ...x, percentOff: num(e.target.value) } : x)) } })}
              />
              % off
              <button type="button" className={smallBtn} onClick={() => set({ pricing: { ...p.pricing, discounts: p.pricing.discounts.filter((_, j) => j !== i) } })}>
                Remove
              </button>
            </li>
          ))}
        </ul>
        <button
          type="button"
          className={`${smallBtn} mt-3`}
          onClick={() => set({ pricing: { ...p.pricing, discounts: [...p.pricing.discounts, { fromStrips: p.maxStrips, percentOff: 5 }] } })}
        >
          Add a discount
        </button>

        <div className="mt-6 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <caption className="mb-2 text-left font-semibold">What customers pay</caption>
            <thead className="text-ink/60">
              <tr>
                <th className="py-1.5 pr-4 font-semibold">Strips</th>
                <th className="py-1.5 pr-4 font-semibold">Patches</th>
                <th className="py-1.5 pr-4 font-semibold">Full price</th>
                <th className="py-1.5 pr-4 font-semibold">Discount</th>
                <th className="py-1.5 text-right font-semibold">Pack price</th>
              </tr>
            </thead>
            <tbody className="tabular-nums">
              {table.map((r) => (
                <tr key={r.n} className="border-t border-[color-mix(in_srgb,var(--color-ink)_10%,transparent)]">
                  <td className="py-1.5 pr-4">{r.n}</td>
                  <td className="py-1.5 pr-4">{r.n * p.patchesPerStrip}</td>
                  <td className="py-1.5 pr-4">{rupees(r.full)}</td>
                  <td className="py-1.5 pr-4">{r.off ? `${r.off}%` : "–"}</td>
                  <td className="py-1.5 text-right font-semibold">{rupees(r.price)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {canSyncShopify && (
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button type="button" className={smallBtn} disabled={sync.busy} onClick={() => sync.run(syncPrices)}>
              {sync.busy ? "Updating…" : "Update prices in Shopify"}
            </button>
            <Status state={sync.state} />
          </div>
        )}
      </Card>

      <Card title="Sizes" description="Patch sizes customers can pick, in the order they show on the shop (Up and Down to reorder). “In stock” off shows it greyed out as Out of stock; “Shown” off hides it completely.">
        <ul className="space-y-3">
          {p.sizes.map((s, i) => (
            <li key={i} className="grid gap-3 rounded-2xl p-3 ring-1 ring-[color-mix(in_srgb,var(--color-ink)_10%,transparent)] sm:grid-cols-[6rem_1fr_1fr_auto]">
              <Field label="Millimetres">
                <input className={inputCls} type="number" min={3} max={40} value={s.mm} onChange={(e) => setSize(i, { mm: num(e.target.value), label: `${e.target.value} mm` })} />
              </Field>
              <Field label="Shown as">
                <input className={inputCls} value={s.label} onChange={(e) => setSize(i, { label: e.target.value })} />
              </Field>
              <Field label="Name">
                <input className={inputCls} value={s.name} onChange={(e) => setSize(i, { name: e.target.value })} />
              </Field>
              <div className="flex flex-col justify-end gap-2">
                <RowControls index={i} count={p.sizes.length} label={s.label} onMove={(to) => set({ sizes: move(p.sizes, i, to) })} onRemove={() => set({ sizes: p.sizes.filter((_, j) => j !== i) })} />
              </div>
              <div className="flex flex-wrap gap-6 sm:col-span-4">
                <Toggle checked={s.enabled !== false} onChange={(v) => setSize(i, { enabled: v })} label="Shown on the shop" />
                <Toggle checked={!s.soldOut} onChange={(v) => setSize(i, { soldOut: !v })} label="In stock" />
                <Toggle checked={!!s.popular} onChange={(v) => setSize(i, { popular: v })} label={`“${p.popularLabel}” badge`} />
              </div>
            </li>
          ))}
        </ul>
        <button type="button" className={`${smallBtn} mt-3`} onClick={() => set({ sizes: [...p.sizes, { id: "", label: "14 mm", name: "Extra large", mm: 14 }] })}>
          Add a size
        </button>
      </Card>

      <Card title="Shapes" description="The four patch shapes, in the order they show on the shop: use Up and Down to reorder. Mark one out of stock, or hide any your manufacturer doesn't make.">
        <ul className="grid gap-3 sm:grid-cols-2">
          {p.shapes.map((s, i) => (
            <li key={s.id} className="flex items-center gap-4 rounded-2xl p-3 ring-1 ring-[color-mix(in_srgb,var(--color-ink)_10%,transparent)]">
              <ShapeIcon shape={s.id} className="size-12 shrink-0" />
              <div className="min-w-0 flex-1 space-y-2">
                <input className={inputCls} aria-label="Shape name" value={s.label} onChange={(e) => set({ shapes: p.shapes.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)) })} />
                <div className="flex flex-wrap gap-4">
                  <Toggle checked={s.enabled !== false} onChange={(v) => set({ shapes: p.shapes.map((x, j) => (j === i ? { ...x, enabled: v } : x)) })} label="Shown" />
                  <Toggle checked={!s.soldOut} onChange={(v) => set({ shapes: p.shapes.map((x, j) => (j === i ? { ...x, soldOut: !v } : x)) })} label="In stock" />
                  <Toggle checked={!!s.popular} onChange={(v) => set({ shapes: p.shapes.map((x, j) => (j === i ? { ...x, popular: v } : x)) })} label="Badge" />
                </div>
                <RowControls index={i} count={p.shapes.length} label={s.label} onMove={(to) => set({ shapes: move(p.shapes, i, to) })} />
              </div>
            </li>
          ))}
        </ul>
      </Card>

      <Card title="Colours" description="In the order they show on the shop (Up and Down to reorder). See-through colours show under “Barely there”, skin tones under “pupi nude”, and the rest under “Be pupi bold”. Each colour also recolours the whole site while a customer designs with it. Out-of-stock colours show greyed out.">
        <ul className="space-y-3">
          {p.colours.map((c, i) => (
            <li key={i} className="grid gap-3 rounded-2xl p-3 ring-1 ring-[color-mix(in_srgb,var(--color-ink)_10%,transparent)] sm:grid-cols-[auto_1fr_2fr]">
              <Field label="Colour">
                <input type="color" className="h-11 w-16 cursor-pointer rounded-xl" value={c.hex} onChange={(e) => setColour(i, { hex: e.target.value })} />
              </Field>
              <Field label="Name">
                <input className={inputCls} value={c.label} onChange={(e) => setColour(i, { label: e.target.value })} />
              </Field>
              <Field label="Line shown under the pack">
                <input className={inputCls} value={c.headline} onChange={(e) => setColour(i, { headline: e.target.value })} />
              </Field>
              <div className="flex flex-wrap items-center gap-x-6 gap-y-3 sm:col-span-3">
                <Toggle checked={c.enabled !== false} onChange={(v) => setColour(i, { enabled: v })} label="Shown on the shop" />
                <Toggle checked={!c.soldOut} onChange={(v) => setColour(i, { soldOut: !v })} label="In stock" />
                <Toggle checked={!!c.popular} onChange={(v) => setColour(i, { popular: v })} label="Badge" />
                <Toggle checked={!!c.glass} onChange={(v) => setColour(i, { glass: v })} label="See-through" />
                <Toggle checked={!!c.nude} onChange={(v) => setColour(i, { nude: v })} label="Skin tone (pupi nude)" />
                <div className="ml-auto">
                  <RowControls index={i} count={p.colours.length} label={c.label} onMove={(to) => set({ colours: move(p.colours, i, to) })} onRemove={() => set({ colours: p.colours.filter((_, j) => j !== i) })} />
                </div>
              </div>
            </li>
          ))}
        </ul>
        <button type="button" className={`${smallBtn} mt-3`} onClick={() => set({ colours: [...p.colours, { id: "", label: "New colour", headline: "", hex: "#F7C873" }] })}>
          Add a colour
        </button>
      </Card>

      <Card title="Case colours" description="Every pack comes with one PUPI case; customers pick its colour. The case keeps its own colour whatever patch colour they choose. In the order they show on the shop.">
        <ul className="space-y-3">
          {p.cases.map((c, i) => (
            <li key={i} className="grid gap-3 rounded-2xl p-3 ring-1 ring-[color-mix(in_srgb,var(--color-ink)_10%,transparent)] sm:grid-cols-[auto_1fr_auto]">
              <Field label="Colour">
                <input type="color" className="h-11 w-16 cursor-pointer rounded-xl" value={c.hex} onChange={(e) => setCase(i, { hex: e.target.value })} />
              </Field>
              <Field label="Name">
                <input className={inputCls} value={c.label} onChange={(e) => setCase(i, { label: e.target.value })} />
              </Field>
              <div className="flex flex-col justify-end">
                <RowControls index={i} count={p.cases.length} label={c.label} onMove={(to) => set({ cases: move(p.cases, i, to) })} onRemove={() => set({ cases: p.cases.filter((_, j) => j !== i) })} />
              </div>
              <div className="flex flex-wrap gap-6 sm:col-span-3">
                <Toggle checked={c.enabled !== false} onChange={(v) => setCase(i, { enabled: v })} label="Shown on the shop" />
                <Toggle checked={!c.soldOut} onChange={(v) => setCase(i, { soldOut: !v })} label="In stock" />
                <Toggle checked={!!c.popular} onChange={(v) => setCase(i, { popular: v })} label="Badge" />
              </div>
            </li>
          ))}
        </ul>
        <button type="button" className={`${smallBtn} mt-3`} onClick={() => set({ cases: [...p.cases, { id: "", label: "New colour", hex: "#E9D8C8" }] })}>
          Add a case colour
        </button>
      </Card>

      <Card title="Labels">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Badge text" hint="Shown on options with the badge switched on.">
            <input className={inputCls} value={p.popularLabel} onChange={(e) => set({ popularLabel: e.target.value })} />
          </Field>
          <div className="flex items-end pb-2">
            <Toggle checked={p.confirmed} onChange={(v) => set({ confirmed: v })} label="These options and prices are final" hint="Hides the “confirm before launch” notes on the shop." />
          </div>
        </div>
      </Card>

      <SaveBar state={save.state} onSave={() => save.run(() => savePack(p))} />
    </div>
  );
}
