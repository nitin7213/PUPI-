"use client";

import { useActionState, useRef, useState } from "react";
import { collabAction, joinAction } from "@/app/creators/actions";

const input =
  "h-12 w-full rounded-2xl bg-cream px-4 text-base outline-none shadow-[inset_0_0_0_1.5px_color-mix(in_srgb,var(--color-ink)_22%,transparent)] focus:shadow-[inset_0_0_0_2px_var(--color-ink)]";

function Message({ state }: { state: { ok: boolean; message: string } | null }) {
  return state && !state.ok ? (
    <p role="alert" className="rounded-2xl bg-blush px-4 py-3 text-sm font-semibold">
      {state.message}
    </p>
  ) : null;
}

/** Steps 2 and 3: Instagram handle (and payout UPI), then the code. */
export function JoinForm({ buyer, commission }: { buyer: number; commission: number }) {
  const [state, action, pending] = useActionState(joinAction, null);
  return (
    <form action={action} className="space-y-3">
      <label className="block">
        <span className="mb-1.5 block text-sm font-semibold">Your Instagram handle</span>
        <input name="handle" required className={input} placeholder="@yourname" autoComplete="off" />
      </label>
      <label className="block">
        <span className="mb-1.5 block text-sm font-semibold">UPI ID for payouts (optional, you can add it later)</span>
        <input name="upi" className={input} placeholder="name@bank" autoComplete="off" />
      </label>
      <label className="flex cursor-pointer items-start gap-3 text-sm leading-snug">
        <input name="agree" type="checkbox" required className="mt-0.5 size-4 accent-[var(--color-ink)]" />
        I understand my followers get {buyer}% off with my code, and I earn {commission}% of each order that uses it.
      </label>
      <Message state={state} />
      <button className="patch-cta patch-cta-solid w-full" disabled={pending}>
        {pending ? "Making your code…" : "Get my code"}
      </button>
    </form>
  );
}

/** Tap to copy, with a tick once copied. */
export function CopyField({ label, value, big = false }: { label: string; value: string; big?: boolean }) {
  const [copied, setCopied] = useState(false);
  return (
    <div>
      <p className="mb-1.5 text-sm font-semibold">{label}</p>
      <button
        type="button"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(value);
            setCopied(true);
            setTimeout(() => setCopied(false), 1600);
          } catch {}
        }}
        className={`flex w-full cursor-pointer items-center justify-between gap-3 rounded-2xl bg-cream px-4 text-left shadow-[inset_0_0_0_1.5px_var(--color-bubblegum)] hover:bg-blush ${big ? "h-16 text-2xl font-extrabold tracking-wide" : "h-12 text-sm"}`}
        aria-label={copied ? `${label} copied` : `Copy ${label.toLowerCase()}`}
      >
        <span className="truncate">{value}</span>
        <span className="shrink-0 text-sm font-semibold text-ink/70">{copied ? "Copied ✓" : "Copy"}</span>
      </button>
    </div>
  );
}

/** For bigger creators: tell the team about you; they reach out. */
export function CollabForm() {
  const [state, action, pending] = useActionState(collabAction, null);
  return (
    <form action={action} className="space-y-3">
      <label className="block">
        <span className="mb-1.5 block text-sm font-semibold">Your Instagram handle</span>
        <input name="handle" required className={input} placeholder="@yourname" autoComplete="off" />
      </label>
      <label className="block">
        <span className="mb-1.5 block text-sm font-semibold">Followers</span>
        <select name="followers" required className={input} defaultValue="">
          <option value="" disabled>
            Choose roughly
          </option>
          <option>10k–50k</option>
          <option>50k–100k</option>
          <option>100k–500k</option>
          <option>500k–1M</option>
          <option>1M+</option>
        </select>
      </label>
      <label className="block">
        <span className="mb-1.5 block text-sm font-semibold">Phone or WhatsApp (optional)</span>
        <input name="phone" type="tel" className={input} autoComplete="tel" />
      </label>
      <label className="block">
        <span className="mb-1.5 block text-sm font-semibold">What would you like to do with PUPI? (optional)</span>
        <textarea name="message" rows={3} className={`${input} h-auto py-3`} />
      </label>
      <Message state={state} />
      <button className="patch-cta patch-cta-outline w-full" disabled={pending}>
        {pending ? "Sending…" : "Send to the PUPI team"}
      </button>
    </form>
  );
}

/**
 * "Want a bigger collab?" link: opens the collab form in a dialog, so the page
 * shows only the creator code until someone asks for it.
 */
export function CollabDialog({ heading, text, children }: { heading: string; text: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button type="button" onClick={() => ref.current?.showModal()} className="cursor-pointer font-semibold underline underline-offset-4">
        {heading}
      </button>
      <dialog
        ref={ref}
        aria-labelledby="collab-title"
        onClick={(e) => e.target === ref.current && ref.current?.close()}
        className="m-auto w-[min(32rem,calc(100vw-2rem))] rounded-[2rem] border-[1.5px] border-bubblegum bg-cream p-0 text-ink shadow-2xl backdrop:bg-black/50"
      >
        <div className="max-h-[85svh] overflow-y-auto p-6 md:p-8">
          <div className="flex items-start justify-between gap-4">
            <h2 id="collab-title" className="display text-3xl">
              {heading}
            </h2>
            <button
              type="button"
              onClick={() => ref.current?.close()}
              className="-mt-1 -mr-2 grid size-10 shrink-0 cursor-pointer place-items-center rounded-full hover:bg-blush"
              aria-label="Close"
            >
              <svg width="16" height="16" viewBox="0 0 18 18" aria-hidden="true">
                <path d="M2 2l14 14M16 2L2 16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
            </button>
          </div>
          <p className="mt-2 text-ink/75">{text}</p>
          <div className="mt-6">{children}</div>
        </div>
      </dialog>
    </>
  );
}
