import type { Metadata } from "next";
import { site } from "@/site.config";
import { Draft } from "@/components/ui/Draft";
import { getSettings } from "@/lib/settings/server";

export const metadata: Metadata = {
  title: "Contact",
  description: "How to reach PUPI about an order or a question.",
  alternates: { canonical: "/contact" },
};

export default async function ContactPage() {
  await getSettings();
  const b = site.business;
  const rows = [
    { label: "Email", value: b.email, href: b.email && `mailto:${b.email}` },
    { label: "Phone", value: b.phone, href: b.phone && `tel:${b.phone.replace(/\s/g, "")}` },
    { label: "Hours", value: b.hours },
    { label: "Business name", value: b.legalName },
    { label: "Address", value: b.address },
  ];
  return (
    <article className="allow-select wrap max-w-3xl py-16 md:py-24">
      <h1 className="display text-[clamp(2.5rem,6vw,5rem)]">Contact</h1>
      <p className="mt-5 text-xl leading-snug text-ink/80">
        Questions about an order or the patch? Reach us here. Have your order number ready if you have one.
      </p>
      <dl className="mt-10 border-t border-ink/15">
        {rows.map((row) => (
          <div key={row.label} className="flex items-baseline justify-between gap-6 border-b border-ink/15 py-4 text-lg">
            <dt className="text-ink/70">{row.label}</dt>
            <dd className="text-right font-semibold">
              {row.value ? (
                row.href ? (
                  <a href={row.href} className="underline underline-offset-4">
                    {row.value}
                  </a>
                ) : (
                  row.value
                )
              ) : (
                <Draft>add in /admin → Store details</Draft>
              )}
            </dd>
          </div>
        ))}
      </dl>
    </article>
  );
}
