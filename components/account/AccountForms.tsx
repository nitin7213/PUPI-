"use client";

import { useEffect, useId, useState, useTransition } from "react";
import Link from "next/link";
import { finishReset, finishSignUp, resendCode, signIn, startReset, startSignUp, type CodeSent, type Fail } from "@/app/account/actions";
import { PASSWORD_RULES, passwordOk } from "@/lib/password";

const input =
  "h-12 w-full rounded-2xl bg-cream px-4 text-base outline-none shadow-[inset_0_0_0_1.5px_color-mix(in_srgb,var(--color-ink)_22%,transparent)] focus:shadow-[inset_0_0_0_2px_var(--color-ink)]";
const link = "cursor-pointer font-semibold underline underline-offset-4 disabled:cursor-default disabled:no-underline disabled:opacity-60";

type View = "signin" | "signup" | "reset";

function GoogleButton({ label }: { label: string }) {
  return (
    <a
      href="/account/google"
      className="flex h-12 w-full items-center justify-center gap-3 rounded-2xl bg-cream font-semibold shadow-[inset_0_0_0_1.5px_color-mix(in_srgb,var(--color-ink)_22%,transparent)] transition-colors hover:bg-blush"
    >
      <svg viewBox="0 0 24 24" className="size-5" aria-hidden="true">
        <path fill="#4285F4" d="M22.6 12.2c0-.8-.1-1.5-.2-2.2H12v4.2h5.9a5 5 0 0 1-2.2 3.3v2.7h3.6c2.1-1.9 3.3-4.8 3.3-8z" />
        <path fill="#34A853" d="M12 23c3 0 5.5-1 7.3-2.7l-3.6-2.7c-1 .7-2.2 1.1-3.7 1.1-2.9 0-5.3-1.9-6.2-4.5H2.1v2.8A11 11 0 0 0 12 23z" />
        <path fill="#FBBC05" d="M5.8 14.2a6.6 6.6 0 0 1 0-4.3V7.1H2.1a11 11 0 0 0 0 9.9l3.7-2.8z" />
        <path fill="#EA4335" d="M12 5.4c1.6 0 3.1.6 4.2 1.6l3.2-3.2A11 11 0 0 0 2.1 7.1l3.7 2.8C6.7 7.3 9.1 5.4 12 5.4z" />
      </svg>
      {label}
    </a>
  );
}

function Alert({ text }: { text: string | null }) {
  return text ? (
    <p role="alert" className="rounded-2xl bg-blush px-4 py-3 text-sm font-semibold">
      {text}
    </p>
  ) : null;
}

/** Password box with show/hide and a live checklist of the rules. */
function NewPassword({ value, onChange, label = "Password" }: { value: string; onChange: (v: string) => void; label?: string }) {
  const id = useId();
  const [show, setShow] = useState(false);
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          name="password"
          type={show ? "text" : "password"}
          autoComplete="new-password"
          required
          maxLength={200}
          className={`${input} pr-20`}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-describedby={`${id}-rules`}
        />
        <button type="button" onClick={() => setShow(!show)} className="absolute inset-y-0 right-2 my-auto h-9 cursor-pointer rounded-xl px-3 text-sm font-semibold hover:bg-blush">
          {show ? "Hide" : "Show"}
        </button>
      </div>
      <ul id={`${id}-rules`} className="mt-2 grid gap-1 text-sm">
        {PASSWORD_RULES.map((r) => {
          const met = r.test(value);
          return (
            <li key={r.label} className={`flex items-center gap-2 ${met ? "text-ink" : "text-ink/60"}`}>
              <span aria-hidden="true" className={`grid size-4 shrink-0 place-items-center rounded-full text-[10px] ${met ? "bg-ink text-cream" : "shadow-[inset_0_0_0_1.5px_currentColor]"}`}>
                {met ? "✓" : ""}
              </span>
              {r.label}
              <span className="sr-only">{met ? ": done" : ": not yet"}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function CodeInput() {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-semibold">6-digit code</span>
      <input
        name="code"
        inputMode="numeric"
        autoComplete="one-time-code"
        pattern="[0-9 ]{6,7}"
        maxLength={7}
        required
        autoFocus
        className={`${input} text-center text-2xl font-bold tracking-[0.4em]`}
      />
    </label>
  );
}

/** What was sent, a test-mode code if there is one, and "send a new code" with a countdown. */
function CodeNotice({ sent, onResend, busy }: { sent: CodeSent; onResend: () => void; busy: boolean }) {
  const [left, setLeft] = useState(sent.resendIn);
  useEffect(() => {
    setLeft(sent.resendIn);
    const t = setInterval(() => setLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(t);
  }, [sent]);
  return (
    <div className="space-y-3">
      <p role="status" className="rounded-2xl bg-blush px-4 py-3 text-sm font-medium">
        {sent.message}
      </p>
      {sent.testCode && (
        <p className="rounded-2xl border border-dashed border-ink/40 px-4 py-3 text-sm leading-snug">
          Test mode: email sending isn&apos;t set up yet, so here is the code: <strong className="tracking-widest">{sent.testCode}</strong>. Shoppers get it by email once you set it up in Admin → Customers.
        </p>
      )}
      <p className="text-sm text-ink/70">
        Didn&apos;t get it? Check spam, or{" "}
        <button type="button" className={link} disabled={left > 0 || busy} onClick={onResend}>
          {left > 0 ? `send a new code in ${left}s` : "send a new code"}
        </button>
        .
      </p>
    </div>
  );
}

/** Sign in, create an account (details, then an emailed code) or reset a forgotten password. */
export function AccountForms({ google, initialTab = "signin" }: { google: boolean; initialTab?: "signin" | "signup" }) {
  const [view, setView] = useState<View>(initialTab);
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [sent, setSent] = useState<CodeSent | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, start] = useTransition();

  const go = (v: View) => {
    setView(v);
    setSent(null);
    setError(null);
  };
  /** Run a server action; on failure show its message. Success navigates away or returns a code notice. */
  const run = (fn: () => Promise<CodeSent | Fail | void>) =>
    start(async () => {
      setError(null);
      const r = await fn();
      if (!r) return;
      if (r.ok) setSent(r);
      else setError(r.message);
    });
  const submit = (e: React.FormEvent<HTMLFormElement>, fn: (fd: FormData) => Promise<CodeSent | Fail | void>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    run(() => fn(fd));
  };

  const emailField = (
    <label className="block">
      <span className="mb-1.5 block text-sm font-semibold">Email</span>
      <input name="email" type="email" autoComplete="email" required className={input} value={email} onChange={(e) => setEmail(e.target.value)} />
    </label>
  );

  return (
    <div className="w-full max-w-md md:w-[26rem]">
      {view === "reset" ? (
        <div>
          <h2 className="display text-3xl">Reset your password.</h2>
          <button type="button" className={`${link} mt-2 text-sm`} onClick={() => go("signin")}>
            Back to sign in
          </button>
        </div>
      ) : (
        <div role="tablist" aria-label="Account" className="grid grid-cols-2 gap-1 rounded-2xl bg-[color-mix(in_srgb,var(--color-ink)_6%,transparent)] p-1">
          {(
            [
              ["signin", "Sign in"],
              ["signup", "Create account"],
            ] as const
          ).map(([k, label]) => (
            <button
              key={k}
              type="button"
              role="tab"
              aria-selected={view === k}
              onClick={() => go(k)}
              className={`h-11 cursor-pointer rounded-xl font-semibold transition-colors ${view === k ? "bg-cream shadow-sm" : "text-ink/70 hover:text-ink"}`}
            >
              {label}
            </button>
          ))}
        </div>
      )}

      <div className="mt-6 space-y-4">
        {google && view !== "reset" && !sent && (
          <>
            <GoogleButton label={view === "signin" ? "Continue with Google" : "Sign up with Google"} />
            <div className="flex items-center gap-3 text-sm text-ink/60" aria-hidden="true">
              <span className="h-px flex-1 bg-[color-mix(in_srgb,var(--color-ink)_15%,transparent)]" />
              or with email
              <span className="h-px flex-1 bg-[color-mix(in_srgb,var(--color-ink)_15%,transparent)]" />
            </div>
          </>
        )}

        {view === "signin" && (
          <form key="signin" onSubmit={(e) => submit(e, signIn)} className="space-y-3">
            {emailField}
            <label className="block">
              <span className="mb-1.5 flex items-baseline justify-between text-sm font-semibold">
                Password
                <button type="button" className="cursor-pointer text-sm font-medium underline underline-offset-4" onClick={() => go("reset")}>
                  Forgot password?
                </button>
              </span>
              <input name="password" type="password" autoComplete="current-password" required className={input} />
            </label>
            <Alert text={error} />
            <button className="patch-cta patch-cta-solid w-full" disabled={busy}>
              {busy ? "Signing in…" : "Sign in"}
            </button>
          </form>
        )}

        {view === "signup" && (
          <>
            <form key="signup-details" hidden={Boolean(sent)} onSubmit={(e) => submit(e, startSignUp)} className="space-y-3">
              <label className="block">
                <span className="mb-1.5 block text-sm font-semibold">Name</span>
                <input name="name" autoComplete="name" required maxLength={80} className={input} value={name} onChange={(e) => setName(e.target.value)} />
              </label>
              {emailField}
              <NewPassword value={password} onChange={setPassword} />
              <label className="flex cursor-pointer items-start gap-3 text-sm">
                <input name="marketing" type="checkbox" className="mt-0.5 size-4 accent-[var(--color-ink)]" />
                Email me about new colours, shapes and offers. You can stop any time.
              </label>
              {!sent && <Alert text={error} />}
              <button className="patch-cta patch-cta-solid w-full" disabled={busy || !passwordOk(password)}>
                {busy ? "Sending code…" : "Continue"}
              </button>
              <p className="text-xs leading-relaxed text-ink/60">
                We&apos;ll email you a code to confirm it&apos;s your address. By creating an account you agree to our{" "}
                <Link href="/terms" className="underline">terms</Link> and <Link href="/privacy" className="underline">privacy policy</Link>.
              </p>
            </form>
            {sent && (
              <form key="signup-code" onSubmit={(e) => submit(e, (fd) => finishSignUp(sent.email, String(fd.get("code"))))} className="space-y-3">
                <h2 className="display text-3xl">Check your email.</h2>
                <CodeNotice sent={sent} busy={busy} onResend={() => run(() => resendCode("signup", sent.email))} />
                <CodeInput />
                <Alert text={error} />
                <button className="patch-cta patch-cta-solid w-full" disabled={busy}>
                  {busy ? "Checking…" : "Create account"}
                </button>
                <button type="button" className={`${link} text-sm`} onClick={() => { setSent(null); setError(null); }}>
                  Change email or details
                </button>
              </form>
            )}
          </>
        )}

        {view === "reset" &&
          (!sent ? (
            <form key="reset-email" onSubmit={(e) => submit(e, startReset)} className="space-y-3">
              <p className="text-ink/80">Enter the email you signed up with. We&apos;ll send you a code to set a new password.</p>
              {emailField}
              <Alert text={error} />
              <button className="patch-cta patch-cta-solid w-full" disabled={busy}>
                {busy ? "Sending code…" : "Send code"}
              </button>
            </form>
          ) : (
            <form key="reset-code" onSubmit={(e) => submit(e, (fd) => finishReset(sent.email, fd))} className="space-y-3">
              <CodeNotice sent={sent} busy={busy} onResend={() => run(() => resendCode("reset", sent.email))} />
              <CodeInput />
              <NewPassword value={newPassword} onChange={setNewPassword} label="New password" />
              <Alert text={error} />
              <button className="patch-cta patch-cta-solid w-full" disabled={busy || !passwordOk(newPassword)}>
                {busy ? "Saving…" : "Set new password"}
              </button>
              <button type="button" className={`${link} text-sm`} onClick={() => { setSent(null); setError(null); }}>
                Use a different email
              </button>
            </form>
          ))}
      </div>
    </div>
  );
}
