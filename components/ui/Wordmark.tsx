/** PUPI set to fill its container's width exactly, whatever the viewport. */
export function Wordmark({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 1000 322" className={className} aria-hidden="true" focusable="false">
      <text
        x="0"
        y="308"
        textLength="1000"
        lengthAdjust="spacingAndGlyphs"
        fill="currentColor"
        style={{ fontSize: 430, fontWeight: 800, fontStretch: "100%" }}
      >
        PUPI
      </text>
    </svg>
  );
}
