"use client";

import { usePack } from "@/components/pack/PackProvider";
import { colourOf } from "@/lib/pack";
import { PackFan } from "./PackFan";

/** The whole pack in its box, with a line for the colour being designed. */
export function PackPreview() {
  const { active } = usePack();
  return (
    <div>
      <PackFan />
      <p className="display mt-6 text-center text-3xl md:text-4xl" aria-live="polite">
        {colourOf(active).headline}
      </p>
    </div>
  );
}
