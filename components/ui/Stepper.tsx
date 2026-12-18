"use client";

type Props = {
  value: number;
  min?: number;
  max?: number;
  disabled?: boolean;
  label: string;
  onChange: (next: number) => void;
  size?: "md" | "sm";
};

export function Stepper({ value, min = 1, max = 10, disabled, label, onChange, size = "md" }: Props) {
  const box = size === "md" ? "h-13 w-12 text-xl" : "h-10 w-10 text-lg";
  return (
    <div
      role="group"
      aria-label={label}
      className="inline-flex items-center rounded-full shadow-[inset_0_0_0_1.5px_var(--color-ink)]"
    >
      <button
        type="button"
        className={`${box} cursor-pointer rounded-full disabled:cursor-not-allowed disabled:opacity-30`}
        onClick={() => onChange(value - 1)}
        disabled={disabled || value <= min}
        aria-label="Decrease quantity"
      >
        −
      </button>
      <span className="min-w-7 text-center font-semibold tabular-nums" aria-live="polite">
        {value}
      </span>
      <button
        type="button"
        className={`${box} cursor-pointer rounded-full disabled:cursor-not-allowed disabled:opacity-30`}
        onClick={() => onChange(value + 1)}
        disabled={disabled || value >= max}
        aria-label="Increase quantity"
      >
        +
      </button>
    </div>
  );
}
