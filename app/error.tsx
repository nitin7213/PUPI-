"use client";

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="wrap flex min-h-[60svh] flex-col items-start justify-center gap-6 py-20">
      <h1 className="display text-[clamp(2.5rem,7vw,6rem)]">Something broke on our side.</h1>
      <p className="text-xl">Your cart is safe. Try loading the page again.</p>
      <button type="button" onClick={reset} className="btn btn-ink">
        Try again
      </button>
    </div>
  );
}
