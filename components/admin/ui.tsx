"use client";

import { cloneElement, isValidElement, useId, useState } from "react";
import type { Result } from "@/app/admin/actions";

export const inputCls =
  "h-11 w-full rounded-xl bg-[color-mix(in_srgb,var(--color-ink)_4%,var(--color-cream))] px-3.5 text-base outline-none ring-1 ring-[color-mix(in_srgb,var(--color-ink)_18%,transparent)] transition-shadow placeholder:text-ink/40 focus:ring-2 focus:ring-ink disabled:opacity-50";
export const areaCls = inputCls.replace("h-11", "min-h-28 py-2.5 leading-relaxed");
export const smallBtn =
  "inline-flex h-10 cursor-pointer items-center justify-center rounded-full px-4 text-sm font-semibold ring-1 ring-[color-mix(in_srgb,var(--color-ink)_25%,transparent)] transition-colors hover:bg-blush disabled:cursor-not-allowed disabled:opacity-40";
export const primaryBtn =
  "inline-flex h-11 cursor-pointer items-center justify-center rounded-full bg-ink px-6 font-semibold text-cream transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40";

export function PageTitle({ title, intro }: { title: string; intro?: React.ReactNode }) {
  return (
    <header className="mb-8">
      <h1 className="display text-4xl md:text-5xl">{title}</h1>
      {intro && <p className="mt-3 max-w-2xl leading-relaxed text-ink/75">{intro}</p>}
    </header>
  );
}

export function Card({
  title,
  description,
  children,
  actions,
}: {
  title: string;
  description?: React.ReactNode;
  children?: React.ReactNode;
  actions?: React.ReactNode;
}) {
  return (
    <section className="rounded-3xl bg-[color-mix(in_srgb,var(--color-ink)_3%,var(--color-cream))] p-5 ring-1 ring-[color-mix(in_srgb,var(--color-ink)_10%,transparent)] md:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold tracking-tight">{title}</h2>
          {description && <p className="mt-1 max-w-2xl text-sm leading-relaxed text-ink/70">{description}</p>}
        </div>
        {actions}
      </div>
      {children && <div className="mt-5">{children}</div>}
    </section>
  );
}

export function Field({ label, hint, children, className = "" }: { label: string; hint?: React.ReactNode; children: React.ReactNode; className?: string }) {
  const id = useId();
  const control =
    isValidElement<{ id?: string; "aria-describedby"?: string }>(children)
      ? cloneElement(children, { id: `${id}-c`, "aria-describedby": hint ? `${id}-h` : undefined })
      : children;
  return (
    <div className={`block ${className}`}>
      <label htmlFor={`${id}-c`} className="mb-1.5 block text-sm font-semibold">
        {label}
      </label>
      {control}
      {hint && (
        <span id={`${id}-h`} className="mt-1.5 block text-xs leading-relaxed text-ink/60">
          {hint}
        </span>
      )}
    </div>
  );
}

export function Toggle({ checked, onChange, label, hint }: { checked: boolean; onChange: (v: boolean) => void; label: string; hint?: string }) {
  return (
    <label className="flex cursor-pointer items-start gap-3">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="peer sr-only" />
      <span
        aria-hidden="true"
        className="relative mt-0.5 h-6 w-10 shrink-0 rounded-full bg-[color-mix(in_srgb,var(--color-ink)_20%,transparent)] transition-colors peer-checked:bg-ink peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 after:absolute after:top-1 after:left-1 after:size-4 after:rounded-full after:bg-cream after:transition-transform peer-checked:after:translate-x-4"
      />
      <span className="text-sm leading-snug">
        <span className="font-semibold">{label}</span>
        {hint && <span className="block text-ink/60">{hint}</span>}
      </span>
    </label>
  );
}

type SaveState = { status: "idle" | "saving" | "done"; result?: Result };

/** Run a server action and keep its result for display. */
export function useSave() {
  const [state, setState] = useState<SaveState>({ status: "idle" });
  const run = async (fn: () => Promise<Result>) => {
    setState({ status: "saving" });
    try {
      const result = await fn();
      setState({ status: "done", result });
      return result;
    } catch {
      const result = { ok: false, message: "Couldn't reach the server. Check your connection and try again." };
      setState({ status: "done", result });
      return result;
    }
  };
  return { state, run, busy: state.status === "saving" };
}

export function Status({ state }: { state: SaveState }) {
  if (state.status === "saving") return <p role="status" className="text-sm text-ink/70">Saving…</p>;
  if (state.status !== "done" || !state.result) return <p role="status" className="sr-only" />;
  return (
    <p role="status" className={`text-sm font-semibold ${state.result.ok ? "" : "text-[#B4233C]"}`}>
      {state.result.ok ? "✓ " : ""}
      {state.result.message}
    </p>
  );
}

/** Save button with its result, kept in view at the bottom of long forms. */
export function SaveBar({ state, onSave, label = "Save changes", disabled }: { state: SaveState; onSave: () => void; label?: string; disabled?: boolean }) {
  return (
    <div className="sticky bottom-0 z-10 -mx-4 mt-8 flex flex-wrap items-center gap-4 border-t border-[color-mix(in_srgb,var(--color-ink)_12%,transparent)] bg-cream/95 px-4 py-4 backdrop-blur md:-mx-8 md:px-8">
      <button type="button" onClick={onSave} disabled={disabled || state.status === "saving"} className={primaryBtn}>
        {state.status === "saving" ? "Saving…" : label}
      </button>
      <Status state={state} />
    </div>
  );
}

/** Move up, move down and (optionally) remove, for one row in a list. The order is the order on the shop. */
export function RowControls({ index, count, onMove, onRemove, label }: { index: number; count: number; onMove: (to: number) => void; onRemove?: () => void; label: string }) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className="mr-1 grid size-8 place-items-center rounded-full bg-ink text-xs font-bold text-cream" title={`Shown ${index + 1} of ${count} on the shop`}>
        {index + 1}
      </span>
      <button type="button" className={smallBtn} disabled={index === 0} onClick={() => onMove(index - 1)} aria-label={`Move ${label} up`}>
        ↑ Up
      </button>
      <button type="button" className={smallBtn} disabled={index === count - 1} onClick={() => onMove(index + 1)} aria-label={`Move ${label} down`}>
        ↓ Down
      </button>
      {onRemove && (
        <button type="button" className={smallBtn} onClick={onRemove} aria-label={`Remove ${label}`}>
          Remove
        </button>
      )}
    </div>
  );
}

export function move<T>(list: T[], from: number, to: number) {
  const next = list.slice();
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}
