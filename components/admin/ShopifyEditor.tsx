"use client";

import { useState } from "react";
import { createProduct, saveShopify, syncPrices, testShopify, type ConnectionReport, type ShopifyForm } from "@/app/admin/actions";
import { Card, Field, inputCls, primaryBtn, SaveBar, smallBtn, Status, useSave } from "./ui";

type Initial = Omit<ShopifyForm, "storefrontToken" | "adminToken">;

const SCOPES = [
  "read_products, write_products",
  "read_inventory, write_inventory",
  "read_locations",
  "read_orders",
  "read_customers, write_customers",
  "read_discounts, write_discounts",
  "read_files, write_files",
  "read_publications, write_publications",
  "write_legal_policies",
];

export function ShopifyEditor({
  initial,
  saved,
  fromEnv,
  adminConfigured,
}: {
  initial: Initial;
  saved: { storefront: string; admin: string };
  fromEnv: boolean;
  adminConfigured: boolean;
}) {
  const [form, setForm] = useState<ShopifyForm>({ ...initial, storefrontToken: "", adminToken: "" });
  const [report, setReport] = useState<ConnectionReport | null>(null);
  const [testing, setTesting] = useState(false);
  const save = useSave();
  const product = useSave();
  const set = (patch: Partial<ShopifyForm>) => setForm((f) => ({ ...f, ...patch }));

  return (
    <div className="space-y-6">
      {fromEnv && (
        <p className="rounded-2xl bg-blush p-4 text-sm leading-relaxed">
          This site's hosting settings include Shopify keys (SHOPIFY_STORE_DOMAIN and others). Those are in use and
          take priority over what's saved here.
        </p>
      )}

      <Card
        title="1. Your store"
        description="In Shopify admin, open Settings → Domains. Your store address ends in .myshopify.com."
      >
        <Field label="Store address" hint="For example pupi-store.myshopify.com">
          <input className={inputCls} value={form.domain} onChange={(e) => set({ domain: e.target.value })} placeholder="your-store.myshopify.com" />
        </Field>
      </Card>

      <Card
        title="2. Storefront key: prices, cart and checkout"
        description={
          <>
            In Shopify admin, add the <strong>Headless</strong> sales channel (from the Shopify App Store), create a
            storefront, and open its Storefront API settings. Copy the <strong>private access token</strong>.
          </>
        }
      >
        <div className="grid gap-4 sm:grid-cols-[1fr_auto]">
          <Field label="Storefront API token" hint={saved.storefront ? `Saved, ending in …${saved.storefront}. Leave empty to keep it.` : "Not saved yet."}>
            <input className={inputCls} type="password" autoComplete="off" value={form.storefrontToken} onChange={(e) => set({ storefrontToken: e.target.value })} />
          </Field>
          <Field label="Token type">
            <select className={inputCls} value={form.storefrontTokenKind} onChange={(e) => set({ storefrontTokenKind: e.target.value as "private" | "public" })}>
              <option value="private">Private (recommended)</option>
              <option value="public">Public</option>
            </select>
          </Field>
        </div>
      </Card>

      <Card
        title="3. Admin key: stock, prices, sales and uploads"
        description={
          <>
            In Shopify admin, go to Settings → Apps and sales channels → Develop apps, and create an app called
            “PUPI website”. Under Admin API access scopes, tick these, then install the app and copy its{" "}
            <strong>Admin API access token</strong> (it starts with shpat_):
          </>
        }
      >
        <ul className="mb-4 list-disc space-y-1 pl-5 text-sm text-ink/80">
          {SCOPES.map((s) => (
            <li key={s}>
              <code>{s}</code>
            </li>
          ))}
        </ul>
        <Field label="Admin API access token" hint={saved.admin ? `Saved, ending in …${saved.admin}. Leave empty to keep it.` : "Not saved yet."}>
          <input className={inputCls} type="password" autoComplete="off" value={form.adminToken} onChange={(e) => set({ adminToken: e.target.value })} />
        </Field>
      </Card>

      <details className="rounded-3xl px-5 py-4 ring-1 ring-[color-mix(in_srgb,var(--color-ink)_10%,transparent)]">
        <summary className="cursor-pointer font-semibold">Advanced</summary>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Field label="Product handle" hint="The PUPI product's address in Shopify.">
            <input className={inputCls} value={form.productHandle} onChange={(e) => set({ productHandle: e.target.value })} />
          </Field>
          <Field label="API version">
            <input className={inputCls} value={form.apiVersion} onChange={(e) => set({ apiVersion: e.target.value })} />
          </Field>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          {saved.storefront && (
            <button type="button" className={smallBtn} onClick={() => save.run(() => saveShopify({ ...form, clearStorefrontToken: true }))}>
              Remove storefront key
            </button>
          )}
          {saved.admin && (
            <button type="button" className={smallBtn} onClick={() => save.run(() => saveShopify({ ...form, clearAdminToken: true }))}>
              Remove admin key
            </button>
          )}
        </div>
      </details>

      <Card title="4. Check and set up" description="Save first, then check the connection. Creating the product uses the prices in Pack & prices.">
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            className={smallBtn}
            disabled={testing}
            onClick={async () => {
              setTesting(true);
              try {
                setReport(await testShopify());
              } finally {
                setTesting(false);
              }
            }}
          >
            {testing ? "Checking…" : "Check connection"}
          </button>
          <button type="button" className={primaryBtn} disabled={!adminConfigured || product.busy} onClick={() => product.run(createProduct)}>
            {product.busy ? "Working…" : "Create the PUPI product"}
          </button>
          <button type="button" className={smallBtn} disabled={!adminConfigured || product.busy} onClick={() => product.run(syncPrices)}>
            Update prices in Shopify
          </button>
        </div>
        {!adminConfigured && <p className="mt-3 text-sm text-ink/60">Save an admin key to create the product from here.</p>}
        <div className="mt-3">
          <Status state={product.state} />
        </div>
        {report && (
          <dl className="mt-4 space-y-2 text-sm" role="status">
            <div>
              <dt className="font-semibold">Storefront</dt>
              <dd>{report.storefront}</dd>
            </div>
            <div>
              <dt className="font-semibold">Admin</dt>
              <dd>{report.admin}</dd>
            </div>
            {report.product && (
              <div>
                <dt className="font-semibold">Product</dt>
                <dd>{report.product}</dd>
              </div>
            )}
          </dl>
        )}
      </Card>

      <SaveBar
        state={save.state}
        onSave={async () => {
          const r = await save.run(() => saveShopify(form));
          if (r.ok) setForm((f) => ({ ...f, storefrontToken: "", adminToken: "" }));
        }}
      />
    </div>
  );
}
