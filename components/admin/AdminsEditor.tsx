"use client";

import { useState } from "react";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { addAdmin, changePassword, removeAdmin } from "@/app/admin/actions";
import { Card, Field, inputCls, primaryBtn, smallBtn, Status, useSave } from "./ui";

export function AdminsEditor({ admins, me }: { admins: { email: string; createdAt: string }[]; me: string }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const add = useSave();
  const remove = useSave();
  const pw = useSave();

  return (
    <div className="space-y-6">
      <Card title="Who can sign in">
        <ul className="divide-y divide-[color-mix(in_srgb,var(--color-ink)_10%,transparent)]">
          {admins.map((a) => (
            <li key={a.email} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div>
                <p className="font-semibold">
                  {a.email} {a.email === me && <span className="text-sm font-normal text-ink/60">(you)</span>}
                </p>
                <p className="text-sm text-ink/60">Added {new Date(a.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</p>
              </div>
              {a.email !== me && (
                <button type="button" className={smallBtn} onClick={() => remove.run(() => removeAdmin(a.email))}>
                  Remove
                </button>
              )}
            </li>
          ))}
        </ul>
        <Status state={remove.state} />
      </Card>

      <Card title="Add an admin" description="Share the password with them privately. They can change it after signing in.">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Email">
            <input className={inputCls} type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </Field>
          <Field label="Password" hint="At least 10 characters.">
            <PasswordInput className={inputCls} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
          </Field>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-4">
          <button
            type="button"
            className={primaryBtn}
            disabled={add.busy}
            onClick={async () => {
              const r = await add.run(() => addAdmin(email, password));
              if (r.ok) {
                setEmail("");
                setPassword("");
              }
            }}
          >
            Add admin
          </button>
          <Status state={add.state} />
        </div>
      </Card>

      <Card title="Change your password">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Current password">
            <PasswordInput className={inputCls} autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} />
          </Field>
          <Field label="New password" hint="At least 10 characters.">
            <PasswordInput className={inputCls} autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} />
          </Field>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-4">
          <button
            type="button"
            className={primaryBtn}
            disabled={pw.busy}
            onClick={async () => {
              const r = await pw.run(() => changePassword(current, next));
              if (r.ok) {
                setCurrent("");
                setNext("");
              }
            }}
          >
            Change password
          </button>
          <Status state={pw.state} />
        </div>
      </Card>
    </div>
  );
}
