"use client";

import { usePack } from "@/components/pack/PackProvider";
import { ShapeIcon } from "@/components/patch/ShapeIcon";
import { caseOf, colourOf, describeChoice } from "@/lib/pack";
import { pack } from "@/pack.config";
import { CaseSwatch } from "@/components/ui/CaseSwatch";

/** What's in the pack so far, strip by strip, with edit and remove. */
export function PackSummary() {
  const { strips, active, select, remove, canRemove, caseId } = usePack();
  const kase = caseOf(caseId);
  return (
    <section aria-labelledby="pack-summary" className="border-t border-ink/15 pt-5">
      <h3 id="pack-summary" className="text-xl font-bold tracking-tight md:text-2xl">
        Your pack
      </h3>
      <ol className="mt-3 grid gap-x-6 sm:grid-cols-2">
        {strips.map((strip, i) => {
          const editing = strip.id === active.id;
          return (
            <li key={strip.id} className="flex items-center gap-3 border-b border-ink/10 py-2.5">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--color-ink)_12%,transparent)]">
                <ShapeIcon shape={strip.shape} fill={colourOf(strip).theme.bubblegum} className="size-7" />
              </span>
              <p className="min-w-0 flex-1 leading-tight">
                <span className="font-semibold">Strip {i + 1}</span>
                <span className="block truncate text-sm text-ink/70">{describeChoice(strip)}</span>
              </p>
              {editing ? (
                <span className="px-1 text-sm font-semibold">Editing</span>
              ) : (
                <button
                  type="button"
                  onClick={() => select(strip.id)}
                  className="cursor-pointer px-1 py-2 text-sm underline underline-offset-4"
                  aria-label={`Edit strip ${i + 1}`}
                >
                  Edit
                </button>
              )}
              {canRemove && (
                <button
                  type="button"
                  onClick={() => remove(strip.id)}
                  className="grid size-8 cursor-pointer place-items-center rounded-full hover:bg-blush"
                  aria-label={`Remove strip ${i + 1}`}
                >
                  <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true">
                    <path d="M1 1l8 8M9 1L1 9" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                  </svg>
                </button>
              )}
            </li>
          );
        })}
      </ol>
      <p className="mt-3 flex items-center gap-2 font-semibold">
        <CaseSwatch hex={kase.hex} logo={kase.logo} className="size-10 rounded-xl" />
        <span className="leading-tight">
          {kase.label} case
          <span className="block text-sm font-normal text-ink/70">Free with every pack. Holds a sheet of {pack.patchesPerSheet}, with a mirror.</span>
        </span>
      </p>
      <p className="mt-2 text-sm text-ink/70">
        {strips.length} strips of {pack.patchesPerStrip} patches, {strips.length * pack.sheetsPerStrip} sheets of {pack.patchesPerSheet} in all. A pack holds{" "}
        {pack.minStrips} to {pack.maxStrips} strips.
      </p>
    </section>
  );
}
