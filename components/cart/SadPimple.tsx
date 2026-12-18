/**
 * The empty cart: a sad little pimple with nothing to cover it. Drawn in the
 * pack's theme colours, so it matches whatever colour is being built. It sighs
 * and a tear rolls down now and then (still for reduced motion).
 */
export function SadPimple({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 160 140" className={className} aria-hidden="true" focusable="false">
      <ellipse cx="80" cy="128" rx="52" ry="7" fill="var(--color-ink)" opacity="0.08" />
      <g className="pimple-sigh">
        {/* the bump */}
        <path
          d="M22 122 C22 96 38 70 56 52 C66 41 72 30 80 30 C88 30 94 41 104 52 C122 70 138 96 138 122 Z"
          fill="var(--color-blush)"
          stroke="var(--color-bubblegum)"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        {/* its whitehead */}
        <circle cx="80" cy="44" r="12" fill="var(--color-cream)" stroke="var(--color-bubblegum)" strokeWidth="2" />
        <circle cx="76" cy="40" r="3.2" fill="#fff" />
        {/* sad brows, eyes and mouth */}
        <path d="M55 78 L68 73 M105 78 L92 73" stroke="var(--color-ink)" strokeWidth="3" strokeLinecap="round" />
        <circle cx="63" cy="87" r="4" fill="var(--color-ink)" />
        <circle cx="97" cy="87" r="4" fill="var(--color-ink)" />
        <path d="M68 108 Q80 98 92 108" fill="none" stroke="var(--color-ink)" strokeWidth="3" strokeLinecap="round" />
        {/* rosy cheeks */}
        <ellipse cx="50" cy="98" rx="7" ry="4" fill="var(--color-bubblegum)" opacity="0.55" />
        <ellipse cx="110" cy="98" rx="7" ry="4" fill="var(--color-bubblegum)" opacity="0.55" />
      </g>
      {/* a tear */}
      <path className="pimple-tear" d="M58 93 C58 93 53 101 53 104 A5 5 0 0 0 63 104 C63 101 58 93 58 93 Z" fill="#fff" stroke="var(--color-bubblegum)" strokeWidth="1.5" />
    </svg>
  );
}
