"use client";

import { useState } from "react";
import { removeCustomer, saveEmail, saveGoogle, sendTestEmail } from "@/app/admin/actions";
import type { CustomerSummary } from "@/lib/customers";
import { Card, Field, inputCls, primaryBtn, smallBtn, Status, useSave } from "./ui";

const day = (iso?: string) => (iso ? new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "–");

export function CustomersList({ customers, creators = [] }: { customers: CustomerSummary[]; creators?: string[] }) {
  const remove = useSave();
  const [confirm, setConfirm] = useState<string | null>(null);
  if (!customers.length) return <p className="text-sm text-ink/70">No accounts yet.</p>;
  return (
    <>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="text-ink/60">
            <tr>
              <th className="py-2 pr-4 font-semibold">Name</th>
              <th className="py-2 pr-4 font-semibold">Email</th>
              <th className="py-2 pr-4 font-semibold">Account</th>
              <th className="py-2 pr-4 font-semibold">Signs in with</th>
              <th className="py-2 pr-4 font-semibold">Offers by email</th>
              <th className="py-2 pr-4 font-semibold">Joined</th>
              <th className="py-2 font-semibold">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {customers.map((c) => (
              <tr key={c.email} className="border-t border-[color-mix(in_srgb,var(--color-ink)_10%,transparent)]">
                <td className="py-2.5 pr-4 font-semibold">{c.name || "–"}</td>
                <td className="py-2.5 pr-4">{c.email}</td>
                <td className="py-2.5 pr-4">{creators.includes(c.email) ? "Creator" : "Shopper"}</td>
                <td className="py-2.5 pr-4">{c.methods.map((m) => (m === "google" ? "Google" : "Email")).join(", ")}</td>
                <td className="py-2.5 pr-4">{c.marketing ? "Yes" : "No"}</td>
                <td className="py-2.5 pr-4 whitespace-nowrap">{day(c.createdAt)}</td>
                <td className="py-2.5 text-right">
                  {confirm === c.email ? (
                    <span className="flex justify-end gap-2">
                      <button type="button" className={smallBtn} onClick={() => remove.run(() => removeCustomer(c.email)).then(() => setConfirm(null))}>
                        Remove
                      </button>
                      <button type="button" className={smallBtn} onClick={() => setConfirm(null)}>
                        Keep
                      </button>
                    </span>
                  ) : (
                    <button type="button" className="cursor-pointer text-sm underline underline-offset-4" onClick={() => setConfirm(c.email)} aria-label={`Remove ${c.email}`}>
                      Remove
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-3">
        <Status state={remove.state} />
      </div>
    </>
  );
}

export function GoogleSetup({ clientId, hasSecret, callback, origin }: { clientId: string; hasSecret: boolean; callback: string; origin: string }) {
  const [id, setId] = useState(clientId);
  const [secret, setSecret] = useState("");
  const save = useSave();
  const on = Boolean(clientId && hasSecret);
  return (
    <Card
      title={`Google sign-in: ${on ? "on" : "off"}`}
      description={
        <>
          Lets shoppers create an account or sign in with their Google account. To switch it on: in Google Cloud Console
          (console.cloud.google.com), create a project, set up the OAuth consent screen, then go to Credentials → Create
          credentials → OAuth client ID → Web application. Add <code>{origin}</code> as an authorised JavaScript origin
          and <code>{callback}</code> as an authorised redirect URI. Copy the client ID and secret here. Do this again
          with your live web address once the site is published.
        </>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Client ID">
          <input className={inputCls} value={id} onChange={(e) => setId(e.target.value)} placeholder="…apps.googleusercontent.com" />
        </Field>
        <Field label="Client secret" hint={hasSecret ? "Saved. Leave empty to keep it." : undefined}>
          <input className={inputCls} type="password" autoComplete="off" value={secret} onChange={(e) => setSecret(e.target.value)} />
        </Field>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button
          type="button"
          className={primaryBtn}
          disabled={save.busy}
          onClick={async () => {
            const r = await save.run(() => saveGoogle(id, secret));
            if (r.ok) setSecret("");
          }}
        >
          Save
        </button>
        {on && (
          <button type="button" className={smallBtn} onClick={() => save.run(() => saveGoogle("", "", true))}>
            Switch off
          </button>
        )}
        <Status state={save.state} />
      </div>
    </Card>
  );
}

type EmailProps = { provider: "" | "brevo" | "resend"; hasKey: boolean; fromEmail: string; fromName: string; testMode: boolean };

/** Where sign-up and password-reset codes are sent from. */
export function EmailSetup({ provider, hasKey, fromEmail, fromName, testMode }: EmailProps) {
  const [p, setP] = useState<"brevo" | "resend">(provider || "brevo");
  const [key, setKey] = useState("");
  const [from, setFrom] = useState(fromEmail);
  const [nameV, setNameV] = useState(fromName || "PUPI");
  const save = useSave();
  const on = Boolean(provider && hasKey && fromEmail);
  return (
    <Card
      title={`Emails for sign-up codes: ${on ? "on" : "off"}`}
      description={
        <>
          When a shopper creates an account or forgets their password, the site emails them a 6-digit code. Sending needs
          an email service; both of these have a free plan.{" "}
          {!on &&
            (testMode
              ? "Until this is set up, while you test on your computer the code is shown on screen instead of emailed."
              : "Until this is set up, shoppers can't create an account by email (Google sign-in still works).")}
        </>
      }
    >
      <fieldset>
        <legend className="mb-2 text-sm font-semibold">Email service</legend>
        <div className="grid gap-3 sm:grid-cols-2">
          {(
            [
              ["brevo", "Brevo", "brevo.com. Sends from an email address you verify with them, so no website domain is needed. API key: Settings → SMTP & API → API keys."],
              ["resend", "Resend", "resend.com. Sends from your own domain once you verify it there (until then, only to your own email). API key: API Keys."],
            ] as const
          ).map(([id, label, hint]) => (
            <label key={id} className={`flex cursor-pointer gap-3 rounded-2xl p-4 ring-1 ${p === id ? "ring-2 ring-ink" : "ring-[color-mix(in_srgb,var(--color-ink)_18%,transparent)]"}`}>
              <input type="radio" name="email-provider" className="mt-1 accent-[var(--color-ink)]" checked={p === id} onChange={() => setP(id)} />
              <span>
                <span className="block font-semibold">{label}</span>
                <span className="mt-1 block text-sm leading-snug text-ink/70">{hint}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <Field label="API key" hint={hasKey ? "Saved. Leave empty to keep it." : undefined}>
          <input className={inputCls} type="password" autoComplete="off" value={key} onChange={(e) => setKey(e.target.value)} />
        </Field>
        <Field label="Send from (email)" hint={p === "brevo" ? "Must be verified in Brevo as a sender." : "Must be on a domain verified in Resend."}>
          <input className={inputCls} type="email" value={from} onChange={(e) => setFrom(e.target.value)} placeholder="hello@yourdomain.com" />
        </Field>
        <Field label="Sender name">
          <input className={inputCls} value={nameV} onChange={(e) => setNameV(e.target.value)} />
        </Field>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button
          type="button"
          className={primaryBtn}
          disabled={save.busy}
          onClick={async () => {
            const r = await save.run(() => saveEmail({ provider: p, apiKey: key, fromEmail: from, fromName: nameV }));
            if (r.ok) setKey("");
          }}
        >
          Save
        </button>
        {on && (
          <>
            <button type="button" className={smallBtn} disabled={save.busy} onClick={() => save.run(() => sendTestEmail())}>
              Send me a test email
            </button>
            <button type="button" className={smallBtn} disabled={save.busy} onClick={() => save.run(() => saveEmail({ provider: "", apiKey: "", fromEmail: "", fromName: "" }, true))}>
              Switch off
            </button>
          </>
        )}
        <Status state={save.state} />
      </div>
    </Card>
  );
}
