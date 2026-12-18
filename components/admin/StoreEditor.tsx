"use client";

import { useState } from "react";
import { saveStore, type StoreForm } from "@/app/admin/actions";
import { Card, Field, inputCls, move, RowControls, SaveBar, smallBtn, Toggle, useSave } from "./ui";

const num = (v: string) => (v === "" ? 0 : Number(v));

export function StoreEditor({ initial }: { initial: StoreForm }) {
  const [f, setF] = useState<StoreForm>(initial);
  const save = useSave();
  const b = f.business;
  const setB = (patch: Partial<StoreForm["business"]>) => setF({ ...f, business: { ...b, ...patch } });

  return (
    <div className="space-y-6">
      <Card title="Contact details" description="Shown on the contact page. Email and phone are also how customers reach you about orders.">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Business name (legal)">
            <input className={inputCls} value={b.legalName} onChange={(e) => setB({ legalName: e.target.value })} />
          </Field>
          <Field label="Email">
            <input className={inputCls} type="email" value={b.email} onChange={(e) => setB({ email: e.target.value })} />
          </Field>
          <Field label="Phone">
            <input className={inputCls} type="tel" value={b.phone} onChange={(e) => setB({ phone: e.target.value })} />
          </Field>
          <Field label="Hours" hint="For example Mon to Sat, 10am to 6pm">
            <input className={inputCls} value={b.hours} onChange={(e) => setB({ hours: e.target.value })} />
          </Field>
          <Field label="Address" className="sm:col-span-2">
            <input className={inputCls} value={b.address} onChange={(e) => setB({ address: e.target.value })} />
          </Field>
        </div>
      </Card>

      <Card title="Social links" description="Shown in the footer. Leave empty to hide.">
        <div className="grid gap-4 sm:grid-cols-3">
          {(["instagram", "youtube", "facebook"] as const).map((k) => (
            <Field key={k} label={k[0].toUpperCase() + k.slice(1)}>
              <input className={inputCls} value={f.social[k]} placeholder="https://" onChange={(e) => setF({ ...f, social: { ...f.social, [k]: e.target.value } })} />
            </Field>
          ))}
        </div>
      </Card>

      <Card title="Delivery estimate" description="Used by the pincode check when no courier is connected. Working days.">
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Days to dispatch">
            <input className={inputCls} type="number" min={0} value={f.delivery.dispatchDays} onChange={(e) => setF({ ...f, delivery: { ...f.delivery, dispatchDays: num(e.target.value) } })} />
          </Field>
          <Field label="Days in transit, from">
            <input className={inputCls} type="number" min={0} value={f.delivery.transitDays[0]} onChange={(e) => setF({ ...f, delivery: { ...f.delivery, transitDays: [num(e.target.value), f.delivery.transitDays[1]] } })} />
          </Field>
          <Field label="to">
            <input className={inputCls} type="number" min={0} value={f.delivery.transitDays[1]} onChange={(e) => setF({ ...f, delivery: { ...f.delivery, transitDays: [f.delivery.transitDays[0], num(e.target.value)] } })} />
          </Field>
        </div>
        <div className="mt-4">
          <Toggle checked={f.delivery.skipSundays} onChange={(v) => setF({ ...f, delivery: { ...f.delivery, skipSundays: v } })} label="Don't count Sundays" />
        </div>
      </Card>

      <Card title="Product facts" description="The list under the pack box. Leave a value empty to show “to confirm”.">
        <ul className="space-y-3">
          {f.specs.map((s, i) => (
            <li key={i} className="grid items-end gap-3 sm:grid-cols-[1fr_1fr_auto]">
              <Field label="Label">
                <input className={inputCls} value={s.label} onChange={(e) => setF({ ...f, specs: f.specs.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)) })} />
              </Field>
              <Field label="Value">
                <input className={inputCls} value={s.value} onChange={(e) => setF({ ...f, specs: f.specs.map((x, j) => (j === i ? { ...x, value: e.target.value } : x)) })} />
              </Field>
              <RowControls index={i} count={f.specs.length} label={s.label || "fact"} onMove={(to) => setF({ ...f, specs: move(f.specs, i, to) })} onRemove={() => setF({ ...f, specs: f.specs.filter((_, j) => j !== i) })} />
            </li>
          ))}
        </ul>
        <button type="button" className={`${smallBtn} mt-3`} onClick={() => setF({ ...f, specs: [...f.specs, { label: "", value: "" }] })}>
          Add a fact
        </button>
      </Card>

      <Card title="Analytics" description="Optional. Google Analytics loads only for visitors who allow analytics cookies.">
        <Field label="Google Analytics measurement ID" hint="Looks like G-XXXXXXXXXX">
          <input className={inputCls} value={f.site.gaId} onChange={(e) => setF({ ...f, site: { ...f.site, gaId: e.target.value } })} />
        </Field>
      </Card>

      <Card title="Go live" description="When everything on the Overview checklist is done.">
        <Toggle
          checked={f.site.launchReady}
          onChange={(v) => setF({ ...f, site: { ...f.site, launchReady: v } })}
          label="The shop is live"
          hint="Hides the preview banner and placeholder markers, and lets search engines list the shop."
        />
      </Card>

      <SaveBar state={save.state} onSave={() => save.run(() => saveStore(f))} />
    </div>
  );
}
