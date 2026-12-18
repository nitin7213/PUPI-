"use client";

import { usePack } from "@/components/pack/PackProvider";
import { caseOf, colourOf } from "@/lib/pack";
import { pack } from "@/pack.config";
import { PackCase } from "./PackCase";

/** The whole pack with its case, and a line for the colour being designed. */
export function PackPreview() {
  const { active, caseId } = usePack();
  return (
    <div>
      <PackCase />
      <p className="display mt-6 text-center text-3xl md:text-4xl" aria-live="polite">
        {colourOf(active).headline}
      </p>
      <p className="mx-auto mt-2 max-w-xs text-center text-sm leading-snug text-ink/70">
        Each strip comes as {pack.sheetsPerStrip} sheets of {pack.patchesPerSheet}, with a {caseOf(caseId).label.toLowerCase()} PUPI
        case that holds one sheet and has a mirror inside.
      </p>
    </div>
  );
}
