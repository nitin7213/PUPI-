import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { policies } from "@/content/policies";
import { Draft } from "@/components/ui/Draft";
import { getSettings } from "@/lib/settings/server";
import { Markdown } from "@/lib/markdown";

export function policyMetadata(slug: string): Metadata {
  const policy = policies.find((p) => p.slug === slug);
  return policy
    ? { title: policy.title, description: policy.summary, alternates: { canonical: `/${policy.slug}` } }
    : {};
}

/** A policy page: the text written in /admin → Policies, or an outline of what to write. */
export async function PolicyPage({ slug }: { slug: string }) {
  const policy = policies.find((p) => p.slug === slug);
  if (!policy) notFound();
  const body = (await getSettings()).content.policies[slug]?.body?.trim();

  if (body) {
    return (
      <article className="allow-select wrap max-w-3xl py-16 md:py-24">
        <h1 className="display text-[clamp(2.5rem,6vw,5rem)]">{policy.title}</h1>
        <div className="mt-10">
          <Markdown source={body} />
        </div>
      </article>
    );
  }

  return (
    <article className="allow-select wrap max-w-3xl py-16 md:py-24">
      <h1 className="display text-[clamp(2.5rem,6vw,5rem)]">{policy.title}</h1>
      <p className="mt-5 text-xl leading-snug text-ink/80">{policy.summary}</p>
      <p className="mt-8 rounded-2xl border border-dashed border-ink/50 px-5 py-4 leading-snug">
        This page is an outline, not a policy. Each section below says what needs to be written. Write the real
        policy in /admin → Policies before launch.
      </p>
      <div className="mt-10 space-y-10">
        {policy.sections.map((section) => (
          <section key={section.heading}>
            <h2 className="text-2xl font-bold tracking-tight">{section.heading}</h2>
            <p className="mt-3 text-lg leading-relaxed text-ink/80">
              <Draft>to write</Draft> {section.todo}
            </p>
          </section>
        ))}
      </div>
    </article>
  );
}
