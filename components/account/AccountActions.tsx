"use client";

import { useState } from "react";
import { deleteAccountAction, setMarketingAction, signOutAction } from "@/app/account/actions";

export function MarketingToggle({ initial }: { initial: boolean }) {
  const [on, setOn] = useState(initial);
  return (
    <label className="flex cursor-pointer items-start gap-3">
      <input
        type="checkbox"
        checked={on}
        onChange={async (e) => {
          setOn(e.target.checked);
          await setMarketingAction(e.target.checked);
        }}
        className="mt-1 size-4 accent-[var(--color-ink)]"
      />
      <span>Email me about new colours, shapes and offers.</span>
    </label>
  );
}

export function SignOutButton() {
  return (
    <form action={signOutAction}>
      <button className="patch-cta patch-cta-outline">Sign out</button>
    </form>
  );
}

export function DeleteAccount() {
  const [confirm, setConfirm] = useState(false);
  if (!confirm) {
    return (
      <button type="button" onClick={() => setConfirm(true)} className="cursor-pointer text-sm underline underline-offset-4">
        Delete my account
      </button>
    );
  }
  return (
    <form action={deleteAccountAction} className="space-y-3 rounded-2xl bg-blush p-4">
      <p className="text-sm leading-relaxed">
        This deletes your account and sign-in from this site. Records of past orders stay with the shop, as the law
        requires for invoices.
      </p>
      <div className="flex flex-wrap gap-2">
        <button className="btn btn-ink min-h-10 px-4 text-sm">Delete my account</button>
        <button type="button" onClick={() => setConfirm(false)} className="btn btn-line min-h-10 px-4 text-sm">
          Keep it
        </button>
      </div>
    </form>
  );
}
