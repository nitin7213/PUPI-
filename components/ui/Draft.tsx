import { site } from "@/site.config";

/**
 * Marks copy or data that still needs the real thing from the business.
 * Hidden once NEXT_PUBLIC_LAUNCH_READY=true.
 */
export function Draft({ children = "to confirm", tone = "ink" }: { children?: React.ReactNode; tone?: "ink" | "cream" }) {
  if (site.launchReady) return null;
  return (
    <span
      className={`inline-block rounded-full border border-dashed px-2.5 py-1 align-middle text-xs leading-none font-medium ${
        tone === "cream" ? "border-cream/60 text-cream/80" : "border-ink/50 text-ink/70"
      }`}
    >
      {children}
    </span>
  );
}
