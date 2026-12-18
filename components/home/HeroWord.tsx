"use client";

import { useShopper } from "@/components/ConfigProvider";
import { Wordmark } from "@/components/ui/Wordmark";

/**
 * The big word in the hero: PUPI, or "Hi, name" for a signed-in shopper, set in
 * the same type, slightly see-through. Like the wordmark it fills the width
 * exactly and keeps the same height, so nothing below moves.
 */
export function HeroWord() {
  const shopper = useShopper();
  if (!shopper) return <Wordmark className="w-full" />;
  const name = shopper.name.length > 12 ? `${shopper.name.slice(0, 11)}…` : shopper.name;
  const text = `Hi, ${name}`;
  // Size the letters so the line is about as wide as the space; textLength then makes it exact.
  const fontSize = Math.min(430, Math.round(1000 / (text.length * 0.42)));
  return (
    <svg viewBox="0 0 1000 322" className="w-full" role="img" aria-label={text}>
      <text
        x="0"
        y="308"
        textLength="1000"
        lengthAdjust="spacingAndGlyphs"
        fill="color-mix(in srgb, var(--color-ink) 72%, transparent)"
        style={{ fontSize, fontWeight: 800, fontStretch: "100%", letterSpacing: "-0.02em" }}
      >
        {text}
      </text>
    </svg>
  );
}
