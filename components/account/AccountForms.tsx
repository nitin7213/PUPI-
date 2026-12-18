"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { signInAction, signUpAction } from "@/app/account/actions";

const input =
  "h-12 w-full rounded-2xl bg-cream px-4 text-base outline-none shadow-[inset_0_0_0_1.5px_color-mix(in_srgb,var(--color-ink)_22%,transparent)] focus:shadow-[inset_0_0_0_2px_var(--color-ink)]";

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

function Message({ state }: { state: { message: string } | null }) {
  return state ? (
    <p role="alert" className="rounded-2xl bg-blush px-4 py-3 text-sm font-semibold">
      {state.message}
    </p>
  ) : null;
}

/** Sign in or create an account, with email or Google. */
export function AccountForms({ google, initialTab = "signin" }: { google: boolean; initialTab?: "signin" | "signup" }) {
  const [tab, setTab] = useState<"signin" | "signup">(initialTab);
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [inState, signIn, signingIn] = useActionState(signInAction, null);
  const [upState, signUp, signingUp] = useActionState(signUpAction, null);

  return (
    <div className="w-full max-w-md md:w-[26rem]">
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
            aria-selected={tab === k}
            onClick={() => setTab(k)}
            className={`h-11 cursor-pointer rounded-xl font-semibold transition-colors ${tab === k ? "bg-cream shadow-sm" : "text-ink/70 hover:text-ink"}`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="mt-6 space-y-4">
        {google && (
          <>
            <GoogleButton label={tab === "signin" ? "Continue with Google" : "Sign up with Google"} />
            <div className="flex items-center gap-3 text-sm text-ink/60" aria-hidden="true">
              <span className="h-px flex-1 bg-[color-mix(in_srgb,var(--color-ink)_15%,transparent)]" />
              or with email
              <span className="h-px flex-1 bg-[color-mix(in_srgb,var(--color-ink)_15%,transparent)]" />
            </div>
          </>
        )}

        {tab === "signin" ? (
          <form key="signin" action={signIn} className="space-y-3">
            <label className="block">
              <span className="mb-1.5 block text-sm font-semibold">Email</span>
              <input name="email" type="email" autoComplete="email" required className={input} value={email} onChange={(e) => setEmail(e.target.value)} />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-sm font-semibold">Password</span>
              <input name="password" type="password" autoComplete="current-password" required className={input} />
            </label>
            <Message state={inState} />
            <button className="patch-cta patch-cta-solid w-full" disabled={signingIn}>
              {signingIn ? "Signing in…" : "Sign in"}
            </button>
          </form>
        ) : (
          <form key="signup" action={signUp} className="space-y-3">
            <label className="block">
              <span className="mb-1.5 block text-sm font-semibold">Name</span>
              <input name="name" autoComplete="name" required className={input} value={name} onChange={(e) => setName(e.target.value)} />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-sm font-semibold">Email</span>
              <input name="email" type="email" autoComplete="email" required className={input} value={email} onChange={(e) => setEmail(e.target.value)} />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-sm font-semibold">Password</span>
              <input name="password" type="password" autoComplete="new-password" minLength={8} required className={input} aria-describedby="pw-hint" />
              <span id="pw-hint" className="mt-1.5 block text-xs text-ink/60">
                At least 8 characters.
              </span>
            </label>
            <label className="flex cursor-pointer items-start gap-3 text-sm">
              <input name="marketing" type="checkbox" className="mt-0.5 size-4 accent-[var(--color-ink)]" />
              Email me about new colours, shapes and offers. You can stop any time.
            </label>
            <Message state={upState} />
            <button className="patch-cta patch-cta-solid w-full" disabled={signingUp}>
              {signingUp ? "Creating…" : "Create account"}
            </button>
            <p className="text-xs leading-relaxed text-ink/60">
              By creating an account you agree to our <Link href="/terms" className="underline">terms</Link> and{" "}
              <Link href="/privacy" className="underline">privacy policy</Link>.
            </p>
          </form>
        )}
      </div>
    </div>
  );
}
