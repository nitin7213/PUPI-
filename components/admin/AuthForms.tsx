"use client";

import { useActionState, useState } from "react";
import { loginAction, setupAction } from "@/app/admin/actions";
import { Field, inputCls, primaryBtn } from "./ui";
import { PasswordInput } from "@/components/ui/PasswordInput";

function Message({ state }: { state: { ok: boolean; message: string } | null }) {
  if (!state) return null;
  return (
    <p role="alert" className="rounded-2xl bg-blush px-4 py-3 text-sm font-semibold">
      {state.message}
    </p>
  );
}

// React clears a form after each submit; keep the email typed in so a wrong password doesn't wipe it.
export function LoginForm() {
  const [state, action, pending] = useActionState(loginAction, null);
  const [email, setEmail] = useState("");
  return (
    <form action={action} className="space-y-4">
      <Field label="Email">
        <input name="email" type="email" autoComplete="username" required className={inputCls} value={email} onChange={(e) => setEmail(e.target.value)} />
      </Field>
      <Field label="Password">
        <PasswordInput name="password" autoComplete="current-password" required className={inputCls} />
      </Field>
      <Message state={state} />
      <button className={`${primaryBtn} w-full`} disabled={pending}>
        {pending ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}

export function SetupForm({ needsKey }: { needsKey: boolean }) {
  const [state, action, pending] = useActionState(setupAction, null);
  const [email, setEmail] = useState("");
  return (
    <form action={action} className="space-y-4">
      <Field label="Your email">
        <input name="email" type="email" autoComplete="username" required className={inputCls} value={email} onChange={(e) => setEmail(e.target.value)} />
      </Field>
      <Field label="Password" hint="At least 10 characters.">
        <PasswordInput name="password" autoComplete="new-password" minLength={10} required className={inputCls} />
      </Field>
      <Field label="Password again">
        <PasswordInput name="confirm" autoComplete="new-password" minLength={10} required className={inputCls} />
      </Field>
      {needsKey && (
        <Field label="Setup key" hint="The APP_SECRET value from your hosting settings. It proves you own this site.">
          <PasswordInput name="setupKey" autoComplete="off" required className={inputCls} />
        </Field>
      )}
      <Message state={state} />
      <button className={`${primaryBtn} w-full`} disabled={pending}>
        {pending ? "Creating…" : "Create admin account"}
      </button>
    </form>
  );
}
