"use client";

import { usePack } from "@/components/pack/PackProvider";
import { ShapeIcon } from "@/components/patch/ShapeIcon";
import { colourOf, describeChoice, nextSaving } from "@/lib/pack";
import { CaseSwatch } from "@/components/ui/CaseSwatch";
import { pack, type ShapeId } from "@/pack.config";
import type { Product } from "@/lib/shopify/types";

const card =
  "glassy relative flex cursor-pointer flex-col items-center gap-1.5 rounded-[1.25rem] bg-cream px-2 py-3 text-center shadow-[inset_0_0_0_1.5px_color-mix(in_srgb,var(--color-ink)_18%,transparent)] transition-[background-color,box-shadow] duration-200 hover:shadow-[inset_0_0_0_1.5px_var(--color-ink)] has-checked:bg-blush has-checked:shadow-[inset_0_0_0_2.5px_var(--color-ink)] has-focus-visible:outline-2 has-focus-visible:outline-offset-3 has-disabled:cursor-not-allowed has-disabled:opacity-45 has-disabled:hover:shadow-[inset_0_0_0_1.5px_color-mix(in_srgb,var(--color-ink)_18%,transparent)]";

function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <fieldset className="border-t border-ink/15 pt-4">
      <legend className="float-left mb-3 flex w-full items-baseline gap-2.5 text-xl font-bold tracking-tight md:text-2xl">
        <span className="text-sm font-semibold tabular-nums">{n}</span>
        {title}
      </legend>
      <div className="clear-both">{children}</div>
    </fieldset>
  );
}

/** Greyed-out options can't be picked; this says why. */
function OutOfStock() {
  return (
    <span className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-cream px-2 py-0.5 text-[11px] leading-tight font-semibold whitespace-nowrap text-ink shadow-[0_0_0_1px_color-mix(in_srgb,var(--color-ink)_35%,transparent)]">
      Out of stock
    </span>
  );
}

function Badge({ soldOut, popular }: { soldOut?: boolean; popular?: boolean }) {
  if (soldOut) return <OutOfStock />;
  return popular ? <Popular /> : null;
}

function Popular() {
  return (
    <span className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-ink px-2 py-0.5 text-[11px] leading-tight font-semibold whitespace-nowrap text-cream">
      {pack.popularLabel}
    </span>
  );
}

type Colour = (typeof pack.colours)[number];

/** The colour boxes in step 3, in order. A colour is in the first box whose test it passes. */
const COLOUR_GROUPS: { id: string; title: string; line: string; box: string; has: (c: Colour) => boolean }[] = [
  {
    id: "clear",
    title: "Barely there",
    line: "See-through. Nobody has to know.",
    box: "border-ink/15 bg-cream/60",
    has: (c) => !!c.glass,
  },
  {
    id: "bold",
    title: "Be pupi bold",
    line: "Colour that shows off.",
    box: "border-bubblegum bg-blush/70",
    has: (c) => !c.glass && !c.nude,
  },
  {
    id: "nude",
    title: "pupi nude",
    line: "Skin tones that blend right in.",
    box: "border-[#C99570]/60 bg-[color-mix(in_srgb,#C99570_14%,var(--color-cream))] sm:col-span-2",
    has: (c) => !c.glass && !!c.nude,
  },
];

/** What adding another strip does to the price, shown on hover (or always, on touch screens). */
function addStripHint(product: Product, count: number) {
  if (count >= pack.maxStrips) return `A pack holds up to ${pack.maxStrips} strips.`;
  const next = nextSaving(product, count);
  if (!next) return "Add another strip of 12 patches.";
  return next.strips === count + 1
    ? `Add strip ${count + 1} and the whole pack is ${next.percentOff}% off.`
    : `Keep going: ${next.strips} strips gets the whole pack ${next.percentOff}% off.`;
}

/** Choose a strip, then its size, shape and colour. Sized so all three steps fit one laptop screen. */
/** One colour to pick: swatch and name, with its Bestseller or Out of stock badge. */
function ColourChip({ colour, checked, onPick }: { colour: (typeof pack.colours)[number]; checked: boolean; onPick: () => void }) {
  return (
    <label className="glassy relative flex h-11 cursor-pointer items-center gap-2.5 rounded-full bg-cream pr-5 pl-1.5 font-semibold shadow-[inset_0_0_0_1.5px_color-mix(in_srgb,var(--color-ink)_18%,transparent)] transition-shadow hover:shadow-[inset_0_0_0_1.5px_var(--color-ink)] has-checked:shadow-[inset_0_0_0_2.5px_var(--color-ink)] has-focus-visible:outline-2 has-focus-visible:outline-offset-3 has-disabled:cursor-not-allowed has-disabled:opacity-45 has-disabled:hover:shadow-[inset_0_0_0_1.5px_color-mix(in_srgb,var(--color-ink)_18%,transparent)]">
      <Badge soldOut={colour.soldOut} popular={colour.popular} />
      <input
        type="radio"
        name="colour"
        className="sr-only"
        disabled={colour.soldOut}
        aria-describedby={colour.soldOut ? "out-of-stock-note" : undefined}
        checked={checked}
        onChange={onPick}
      />
      <span
        className="size-8 shrink-0 rounded-full shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--color-ink)_12%,transparent)]"
        style={{ background: colour.swatch ?? colour.theme.bubblegum }}
        aria-hidden="true"
      />
      {colour.label}
    </label>
  );
}

/** One case colour: a little case with the logo, and its name. */
function CaseChip({ kase, checked, onPick }: { kase: (typeof pack.cases)[number]; checked: boolean; onPick: () => void }) {
  return (
    <label className="glassy relative flex h-12 cursor-pointer items-center gap-2.5 rounded-full bg-cream pr-5 pl-1.5 font-semibold shadow-[inset_0_0_0_1.5px_color-mix(in_srgb,var(--color-ink)_18%,transparent)] transition-shadow hover:shadow-[inset_0_0_0_1.5px_var(--color-ink)] has-checked:shadow-[inset_0_0_0_2.5px_var(--color-ink)] has-focus-visible:outline-2 has-focus-visible:outline-offset-3 has-disabled:cursor-not-allowed has-disabled:opacity-45 has-disabled:hover:shadow-[inset_0_0_0_1.5px_color-mix(in_srgb,var(--color-ink)_18%,transparent)]">
      <Badge soldOut={kase.soldOut} popular={kase.popular} />
      <input
        type="radio"
        name="case"
        className="sr-only"
        disabled={kase.soldOut}
        aria-describedby={kase.soldOut ? "case-out-of-stock-note" : undefined}
        checked={checked}
        onChange={onPick}
      />
      <CaseSwatch hex={kase.hex} logo={kase.logo} />
      {kase.label}
    </label>
  );
}

export function PackBuilder({ product }: { product: Product }) {
  const { strips, active, select, update, add, remove, canAdd, canRemove, caseId, setCase } = usePack();
  const largest = Math.max(...pack.sizes.map((s) => s.mm));
  const hint = addStripHint(product, strips.length);

  return (
    <div className="space-y-5">
      <div>
        <p className="mb-2.5 text-sm font-semibold" id="strip-picker-label">
          Your strips. Choose one to design.
        </p>
        <div className="flex flex-wrap gap-2.5 pt-1.5 pr-1.5">
          <div role="radiogroup" aria-labelledby="strip-picker-label" className="contents">
            {strips.map((strip, i) => {
              const selected = strip.id === active.id;
              return (
                <span key={strip.id} className="swell relative">
                  <button
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    aria-label={`Strip ${i + 1}: ${describeChoice(strip)}`}
                    onClick={() => select(strip.id)}
                    className={`flex h-12 cursor-pointer items-center gap-2 rounded-full pr-4 pl-1.5 font-semibold transition-colors ${
                      selected ? "bg-ink text-cream" : "bg-cream shadow-[inset_0_0_0_1.5px_color-mix(in_srgb,var(--color-ink)_25%,transparent)] hover:bg-blush"
                    }`}
                  >
                    <span className="grid size-9 place-items-center rounded-full bg-white">
                      <ShapeIcon shape={strip.shape} fill={colourOf(strip).theme.bubblegum} className="size-7" />
                    </span>
                    {i + 1}
                  </button>
                  {/* Remove: only while the pack has more than the minimum. */}
                  {canRemove && (
                    <button
                      type="button"
                      onClick={() => remove(strip.id)}
                      aria-label={`Remove strip ${i + 1}`}
                      className="absolute -top-1.5 -right-1.5 grid size-6 cursor-pointer place-items-center rounded-full bg-cream text-ink shadow-[0_0_0_1.5px_var(--color-ink)] transition-transform hover:scale-110 after:absolute after:-inset-2 after:content-['']"
                    >
                      <svg width="8" height="8" viewBox="0 0 10 10" aria-hidden="true">
                        <path d="M1 1l8 8M9 1L1 9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                      </svg>
                    </button>
                  )}
                </span>
              );
            })}
          </div>
          <span className="group relative">
            <button
              type="button"
              onClick={add}
              disabled={!canAdd}
              aria-describedby="add-strip-hint"
              className="h-12 cursor-pointer rounded-full border-[1.5px] border-dashed border-ink/50 bg-cream px-5 font-semibold hover:border-ink disabled:cursor-not-allowed disabled:opacity-40"
            >
              Add a strip
            </button>
            {/* On hover or focus: what one more strip saves. */}
            <span
              id="add-strip-hint"
              role="tooltip"
              className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-2.5 w-max max-w-[15rem] -translate-x-1/2 translate-y-1 rounded-2xl bg-ink px-4 py-2.5 text-center text-sm leading-snug font-medium text-cream opacity-0 transition-[opacity,transform] duration-200 group-focus-within:translate-y-0 group-focus-within:opacity-100 group-hover:translate-y-0 group-hover:opacity-100 [@media(hover:none)]:hidden"
            >
              {hint}
            </span>
          </span>
        </div>
        {/* Touch screens have no hover, so the hint is always shown there. */}
        <p className="mt-2.5 hidden text-sm leading-snug font-medium [@media(hover:none)]:block">{hint}</p>
      </div>

      <Step n={1} title="Pick your size.">
        <div className="grid grid-cols-3 gap-2 pt-1.5 sm:gap-2.5">
          {pack.sizes.map((size) => (
            <label key={size.id} className={card}>
              <Badge soldOut={size.soldOut} popular={size.popular} />
              <input
                type="radio"
                name="size"
                className="sr-only"
                disabled={size.soldOut}
                aria-describedby={size.soldOut ? "out-of-stock-note" : undefined}
                checked={active.size === size.id}
                onChange={() => update({ size: size.id })}
              />
              <span className="grid h-10 place-items-center" aria-hidden="true">
                <span
                  className="block rounded-full bg-bubblegum"
                  style={{ width: `${(size.mm / largest) * 2.5}rem`, height: `${(size.mm / largest) * 2.5}rem` }}
                />
              </span>
              <span className="leading-none font-bold">{size.label}</span>
              <span className="text-xs leading-none text-ink/70">{size.name}</span>
            </label>
          ))}
        </div>
      </Step>

      <Step n={2} title="Pick your personality.">
        <div className="grid grid-cols-4 gap-2 pt-1.5 sm:gap-2.5">
          {pack.shapes.map((shape) => (
            <label key={shape.id} className={card}>
              <Badge soldOut={shape.soldOut} popular={shape.popular} />
              <input
                type="radio"
                name="shape"
                className="sr-only"
                disabled={shape.soldOut}
                aria-describedby={shape.soldOut ? "out-of-stock-note" : undefined}
                checked={active.shape === shape.id}
                onChange={() => update({ shape: shape.id as ShapeId })}
              />
              <ShapeIcon shape={shape.id as ShapeId} className="size-10" />
              <span className="text-sm leading-none font-semibold">{shape.label}</span>
            </label>
          ))}
        </div>
      </Step>

      <Step n={3} title="Make it yours.">
        {/* Three boxes: see-through, the bold colours, and pupi nude skin tones. */}
        <div className="grid gap-3 pt-1.5 sm:grid-cols-[auto_minmax(0,1fr)]">
          {COLOUR_GROUPS.map((group) => {
            const colours = pack.colours.filter(group.has);
            if (!colours.length) return null;
            return (
              <div key={group.id} className={`min-w-0 rounded-[1.5rem] border-[1.5px] p-3 shadow-[inset_0_1px_rgb(255_255_255/0.4)] ${group.box}`}>
                <p className="text-sm font-semibold">{group.title}</p>
                <p className="mb-2.5 text-xs leading-snug text-ink/70">{group.line}</p>
                <div className={colours.length > 1 ? "grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:gap-2.5" : "flex flex-wrap gap-2.5"}>
                  {colours.map((colour) => (
                    <ColourChip key={colour.id} colour={colour} checked={active.colour === colour.id} onPick={() => update({ colour: colour.id })} />
                  ))}
                </div>
              </div>
            );
          })}
        </div>
        {(pack.sizes.some((x) => x.soldOut) || pack.shapes.some((x) => x.soldOut) || pack.colours.some((x) => x.soldOut)) && (
          <p id="out-of-stock-note" className="mt-3 text-sm text-ink/70">
            Out of stock for now. Check back soon.
          </p>
        )}
      </Step>

      <Step n={4} title="Pick your case.">
        <p className="-mt-1 mb-3 text-sm leading-snug text-ink/70">
          <span className="font-semibold text-ink">Free with every pack.</span> It holds a sheet of {pack.patchesPerSheet}, has a mirror inside, and keeps its colour whatever patches you pick.
        </p>
        <div className="flex flex-wrap gap-2.5 pt-1.5">
          {pack.cases.map((kase) => (
            <CaseChip key={kase.id} kase={kase} checked={caseId === kase.id} onPick={() => setCase(kase.id)} />
          ))}
        </div>
        {pack.cases.some((c) => c.soldOut) && (
          <p id="case-out-of-stock-note" className="mt-3 text-sm text-ink/70">
            Out of stock for now. Check back soon.
          </p>
        )}
      </Step>
    </div>
  );
}
