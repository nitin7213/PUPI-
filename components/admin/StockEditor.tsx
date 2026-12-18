"use client";

import { useState } from "react";
import { saveStock } from "@/app/admin/actions";
import type { AdminVariant } from "@/lib/shopify/admin";
import { formatMoney } from "@/lib/format";
import { Card, inputCls, smallBtn, Status, Toggle, useSave } from "./ui";

function Row({ v }: { v: AdminVariant }) {
  const [tracked, setTracked] = useState(v.inventoryItem.tracked);
  const [qty, setQty] = useState(String(v.inventoryQuantity ?? 0));
  const [current, setCurrent] = useState(v.inventoryQuantity ?? 0);
  const save = useSave();
  const strips = v.selectedOptions.find((o) => /strip/i.test(o.name))?.value ?? v.title;
  return (
    <li className="grid items-center gap-3 py-4 sm:grid-cols-[1fr_auto_8rem_auto]">
      <div>
        <p className="font-semibold">{strips} strips</p>
        <p className="text-sm text-ink/60">{formatMoney({ amount: v.price, currencyCode: "INR" })}</p>
      </div>
      <Toggle checked={tracked} onChange={setTracked} label="Track stock" />
      <input
        className={inputCls}
        type="number"
        min={0}
        aria-label={`Packs of ${strips} strips in stock`}
        disabled={!tracked}
        value={qty}
        onChange={(e) => setQty(e.target.value)}
      />
      <div className="flex items-center gap-3">
        <button
          type="button"
          className={smallBtn}
          disabled={save.busy}
          onClick={async () => {
            const n = Number(qty);
            const r = await save.run(() => saveStock(v.inventoryItem.id, tracked, tracked ? n : null, current));
            if (r.ok && tracked) setCurrent(n);
          }}
        >
          Save
        </button>
        <Status state={save.state} />
      </div>
    </li>
  );
}

export function StockEditor({ variants }: { variants: AdminVariant[] }) {
  const sorted = variants.slice().sort((a, b) => parseInt(a.title) - parseInt(b.title));
  return (
    <Card title="Packs in stock" description="Stock is counted per pack size, at your main Shopify location.">
      <ul className="divide-y divide-[color-mix(in_srgb,var(--color-ink)_10%,transparent)]">
        {sorted.map((v) => (
          <Row key={v.id} v={v} />
        ))}
      </ul>
    </Card>
  );
}
