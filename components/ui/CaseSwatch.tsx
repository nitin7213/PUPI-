import { Logo } from "@/components/ui/Logo";

/** A tiny PUPI case in its colour, with the logo: how a case colour is shown in lists. */
export function CaseSwatch({ hex, logo, className = "size-9" }: { hex: string; logo: string; className?: string }) {
  return (
    <span
      className={`grid shrink-0 place-items-center rounded-[30%] shadow-[inset_0_1.5px_0_rgb(255_255_255/0.5),inset_0_-2px_0_rgb(58_31_42/0.15),0_0_0_1px_rgb(58_31_42/0.08)] ${className}`}
      style={{ background: hex, color: logo }}
      aria-hidden="true"
    >
      <Logo className="w-[70%]" />
    </span>
  );
}
