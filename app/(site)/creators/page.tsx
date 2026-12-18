import type { Metadata } from "next";
import Link from "next/link";
import { currentCustomer } from "@/lib/customers";
import { getSettings } from "@/lib/settings/server";
import { fillCopy, getAffiliate, getCollab } from "@/lib/affiliates";
import { getShopifyConfig } from "@/lib/shopify/config";
import { salesForCode } from "@/lib/shopify/admin";
import { siteOrigin } from "@/lib/server/origin";
import { formatMoney } from "@/lib/format";
import { CollabDialog, CollabForm, CopyField, JoinForm } from "@/components/creators/ProgramForms";

export const metadata: Metadata = {
  title: "Creator program",
  description: "Get your own PUPI code: your followers save, and you earn on every order.",
  alternates: { canonical: "/creators" },
};

const card = "rounded-[2rem] border-[1.5px] border-bubblegum bg-blush/60 p-6 shadow-[0_10px_24px_rgb(36_32_36/0.06),inset_0_1px_rgb(255_255_255/0.5)] md:p-8";
const inr = (n: number) => formatMoney({ amount: String(n), currencyCode: "INR" });

/** One step of the creator-code path: done (tick), current (ring) or still to come. */
function Step({ n, title, state, children }: { n: number; title: string; state: "done" | "now" | "later"; children?: React.ReactNode }) {
  return (
    <li className="flex gap-4">
      <span
        className={`grid size-9 shrink-0 place-items-center rounded-full text-sm font-bold ${
          state === "done" ? "bg-ink text-cream" : state === "now" ? "bg-cream shadow-[inset_0_0_0_2px_var(--color-ink)]" : "bg-cream/60 text-ink/40"
        }`}
        aria-hidden="true"
      >
        {state === "done" ? "✓" : n}
      </span>
      <div className="min-w-0 flex-1 pt-1.5">
        <p className={`font-semibold ${state === "later" ? "text-ink/45" : ""}`}>
          {title}
          <span className="sr-only">{state === "done" ? " (done)" : state === "now" ? " (next)" : ""}</span>
        </p>
        {children && <div className="mt-3">{children}</div>}
      </div>
    </li>
  );
}

export default async function CreatorsPage() {
  const [{ program }, me, cfg, origin] = await Promise.all([getSettings(), currentCustomer(), getShopifyConfig(), siteOrigin()]);
  const affiliate = me ? await getAffiliate(me.email) : null;
  const t = (text: string) => fillCopy(text, program);
  const copy = program.copy;
  const collab = me ? await getCollab(me.email) : null;
  let stats: { orders: number; sales: number } | null = null;
  if (affiliate && cfg.adminConfigured) {
    try {
      stats = await salesForCode(affiliate.code);
    } catch {
      stats = null;
    }
  }
  const signIn = (
    <Link href="/account?next=/creators" className="patch-cta patch-cta-solid w-full sm:w-auto">
      Sign in or create an account
    </Link>
  );

  return (
    <div className="wrap py-16 md:py-24">
      <header className="max-w-3xl">
        <h1 className="display text-[clamp(2.75rem,7vw,6rem)]">{t(copy.heading)}</h1>
        <p className="mt-5 text-xl leading-snug text-ink/80">{t(copy.intro)}</p>
      </header>

      <section aria-labelledby="how" className="mt-14">
        <h2 id="how" className="display text-3xl">
          How it works
        </h2>
        <ol className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {copy.steps.map((s, i) => (
            <li key={i} className="rounded-[1.5rem] bg-blush/60 p-5">
              <span className="display text-4xl text-ink/30">{i + 1}</span>
              <p className="mt-2 font-semibold">{t(s.title)}</p>
              <p className="mt-1 text-sm leading-snug text-ink/75">{t(s.text)}</p>
            </li>
          ))}
        </ol>
        <p className="mt-4 text-sm text-ink/70">{t(copy.payoutNote)}</p>
      </section>

      <div className="mt-14 max-w-3xl">
        <section aria-labelledby="code" className={card}>
          <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
            <h2 id="code" className="display text-4xl">
              {t(copy.codeHeading)}
            </h2>
            {/* Bigger creators: the collab form opens in a dialog only when asked for. */}
            <CollabDialog heading={t(copy.collabHeading)} text={t(copy.collabText)}>
              {!me ? (
                signIn
              ) : collab ? (
                <p className="rounded-2xl bg-blush px-4 py-3 font-medium">
                  Thanks, {collab.handle}. We have your details
                  {collab.status === "contacted" ? " and have been in touch." : ` and will reach out at ${me.email}.`}
                </p>
              ) : (
                <CollabForm />
              )}
            </CollabDialog>
          </div>
          <p className="mt-2 text-ink/75">{t(copy.codeText)}</p>
          {!program.enabled ? (
            <p className="mt-6 rounded-2xl bg-cream px-4 py-3 font-medium">The program isn&apos;t open right now. Check back soon.</p>
          ) : (
            <ol className="mt-8 space-y-6">
              <Step n={1} title={me ? `Signed in as ${me.email}` : "Sign in or create an account"} state={me ? "done" : "now"}>
                {!me && signIn}
              </Step>
              <Step n={2} title={affiliate ? `Instagram: ${affiliate.handle}` : "Tell us your Instagram"} state={affiliate ? "done" : me ? "now" : "later"}>
                {me && !affiliate && <JoinForm buyer={program.buyerPercent} commission={program.commissionPercent} />}
              </Step>
              <Step n={3} title="Get your code" state={affiliate ? "done" : "later"}>
                {affiliate && (
                  <div className="space-y-3">
                    <CopyField label="Your code" value={affiliate.code} big />
                    <CopyField label="Your share link (puts the code in their cart)" value={`${origin}/?code=${affiliate.code}`} />
                    {affiliate.status === "paused" && <p className="text-sm font-semibold">Your code is paused right now. Contact us to switch it back on.</p>}
                  </div>
                )}
              </Step>
              <Step n={4} title="Share and earn" state={affiliate ? "now" : "later"}>
                {affiliate && (
                  <dl className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
                    {[
                      ["Orders", stats ? String(stats.orders) : "–"],
                      ["Sales", stats ? inr(stats.sales) : "–"],
                      [`You earn (${affiliate.commission}%)`, stats ? inr(Math.round((stats.sales * affiliate.commission) / 100)) : "–"],
                      ["Paid so far", inr(affiliate.paid)],
                    ].map(([k, v]) => (
                      <div key={k} className="rounded-2xl bg-cream px-3 py-2.5">
                        <dt className="text-ink/65">{k}</dt>
                        <dd className="mt-0.5 text-lg font-bold tabular-nums">{v}</dd>
                      </div>
                    ))}
                    {!stats && <p className="col-span-full text-ink/65">Orders and earnings show here once the store is live.</p>}
                    <p className="col-span-full">
                      <Link href="/account" className="font-semibold underline underline-offset-4">
                        Your earnings and payouts are in your account
                      </Link>
                    </p>
                  </dl>
                )}
              </Step>
            </ol>
          )}
        </section>

      </div>
    </div>
  );
}
