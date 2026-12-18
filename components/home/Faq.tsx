import type { Faq as FaqItem } from "@/lib/settings/types";
import { Draft } from "@/components/ui/Draft";

/** Native <details>: keyboard and screen-reader behaviour comes built in. */
export function Faq({ faqs }: { faqs: FaqItem[] }) {
  return (
    <section id="questions" className="py-16 md:py-24">
      <div className="wrap grid gap-10 md:grid-cols-[1fr_1.4fr] md:gap-20">
        <h2 className="display text-[clamp(2.25rem,5vw,4.5rem)]">Questions? We've got you.</h2>
        <div className="border-t border-ink/15">
          {faqs.map((item) => (
            <details key={item.q} className="group border-b border-ink/15">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5 text-xl font-semibold md:text-2xl [&::-webkit-details-marker]:hidden">
                {item.q}
                <span
                  aria-hidden="true"
                  className="relative size-8 shrink-0 rounded-full bg-blush transition-transform duration-300 group-open:rotate-45 before:absolute before:top-1/2 before:left-1/2 before:h-0.5 before:w-3.5 before:-translate-x-1/2 before:-translate-y-1/2 before:bg-ink after:absolute after:top-1/2 after:left-1/2 after:h-3.5 after:w-0.5 after:-translate-x-1/2 after:-translate-y-1/2 after:bg-ink"
                />
              </summary>
              <p className="max-w-2xl pb-6 text-lg leading-relaxed text-ink/80">
                {item.a} {item.draft && <Draft />}
              </p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
