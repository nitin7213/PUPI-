import { site } from "@/site.config";
import { Wordmark } from "@/components/ui/Wordmark";
import { PatchCanvas } from "./PatchCanvas";

export function Hero() {
  return (
    <section className="relative overflow-hidden">
      <div className="wrap relative flex min-h-[calc(100svh-var(--chrome,4rem))] flex-col justify-between gap-10 pt-20 pb-24 sm:pt-8 md:pb-14">
        {/* The wordmark is as wide as the screen allows, but no taller than leaves room for everything below it. */}
        <div className="hero-word @container relative">
          <Wordmark className="w-full" />
          {/* The patch floats over the name; the letters read through it. */}
          <div className="absolute top-1/2 left-[54%] w-[clamp(300px,50cqw,640px)] -translate-x-1/2 -translate-y-[40%] sm:-translate-y-[46%]">
            <PatchCanvas />
          </div>
        </div>

        <div className="relative grid items-end gap-8 md:grid-cols-[1.3fr_1fr]">
          <h1 className="display text-[clamp(2.75rem,7vw,6rem)]">
            <span className="sr-only">{site.name}: </span>
            Small patch.
            <br />
            Big confidence.
          </h1>
          <div className="max-w-md md:justify-self-end">
            <p className="text-lg leading-snug md:text-xl">
              An ultra-thin hydrocolloid patch that turns cloudy to show you when it has absorbed fluid. Pick the
              size, shape and colour of every strip.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
              <a href="#kit" className="patch-cta patch-cta-solid w-full sm:w-auto">
                Build your pack
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
