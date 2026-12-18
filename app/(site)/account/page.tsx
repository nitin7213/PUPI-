import type { Metadata } from "next";
import Link from "next/link";
import { currentCustomer } from "@/lib/customers";
import { googleConfig } from "@/lib/google";
import { getShopifyConfig } from "@/lib/shopify/config";
import { ordersForEmail, type CustomerOrder } from "@/lib/shopify/admin";
import { formatMoney } from "@/lib/format";
import { AccountForms } from "@/components/account/AccountForms";
import { currentAdmin } from "@/lib/admin/session";
import { earningsFor, getAffiliate } from "@/lib/affiliates";
import { getSettings } from "@/lib/settings/server";
import { CopyField } from "@/components/creators/ProgramForms";
import { RequestPayout } from "@/components/account/RequestPayout";
import { SignOutButton as AdminSignOut } from "@/components/admin/SignOutButton";
import { DeleteAccount, MarketingToggle, SignOutButton } from "@/components/account/AccountActions";

export const metadata: Metadata = { title: "Your account", robots: { index: false } };

const ERRORS: Record<string, string> = {
  google: "Google sign-in didn't finish. Try again.",
  "google-off": "Google sign-in isn't switched on yet. Use your email instead.",
};

export default async function AccountPage({ searchParams }: { searchParams: Promise<{ error?: string; welcome?: string; deleted?: string; tab?: string; reset?: string; next?: string }> }) {
  const { error, welcome, deleted, tab, reset, next } = await searchParams;
  const customer = await currentCustomer();

  if (!customer) {
    // An admin who's signed in sees where to go, not the sign-in form again.
    const admin = await currentAdmin();
    if (admin) {
      return (
        <div className="wrap max-w-3xl py-16 md:py-24">
          <h1 className="display text-[clamp(2.5rem,6vw,5rem)]">You&apos;re signed in as admin.</h1>
          <p className="mt-4 text-lg text-ink/80">Signed in as {admin}.</p>
          <div className="mt-8 flex flex-wrap items-center gap-4">
            <Link href="/admin" className="patch-cta patch-cta-solid">
              Open the admin
            </Link>
            <AdminSignOut className="cursor-pointer font-semibold underline underline-offset-4" />
          </div>
        </div>
      );
    }
    const google = (await googleConfig()).configured;
    return (
      <div className="wrap grid gap-12 py-16 md:grid-cols-[1fr_auto] md:items-start md:gap-20 md:py-24">
        <div className="max-w-xl">
          <h1 className="display text-[clamp(2.5rem,6vw,5rem)]">Your PUPI account.</h1>
          <p className="mt-5 text-xl leading-snug text-ink/80">
            Sign in to see your orders and check out faster. No account? Checkout works without one too.
          </p>
          {deleted && <p role="status" className="mt-6 rounded-2xl bg-blush px-5 py-4 font-medium">Your account has been deleted.</p>}
          {error && ERRORS[error] && (
            <p role="alert" className="mt-6 rounded-2xl bg-blush px-5 py-4 font-medium">
              {ERRORS[error]}
            </p>
          )}
        </div>
        <AccountForms google={google} initialTab={tab === "signup" ? "signup" : "signin"} next={next?.startsWith("/") && !next.startsWith("//") ? next : ""} />
      </div>
    );
  }

  let orders: CustomerOrder[] | null = null;
  let ordersNote = "Your orders will show here.";
  if ((await getShopifyConfig()).adminConfigured) {
    try {
      orders = await ordersForEmail(customer.email);
    } catch {
      ordersNote = "Couldn't load your orders just now. Try again later.";
    }
  }
  const first = customer.name.split(/\s+/)[0];
  // A shopper who got a creator code has a creator account: show their earnings.
  const affiliate = await getAffiliate(customer.email);
  const { program } = await getSettings();
  const money = affiliate ? await earningsFor(affiliate) : { stats: null, earned: null, paid: 0, balance: null };
  const inr = (n: number) => formatMoney({ amount: String(n), currencyCode: "INR" });

  return (
    <div className="wrap max-w-3xl py-16 md:py-24">
      <h1 className="display text-[clamp(2.5rem,6vw,5rem)]">{first ? `Hi, ${first}.` : "Your account"}</h1>
      {welcome && <p role="status" className="mt-6 rounded-2xl bg-blush px-5 py-4 font-medium">Welcome to PUPI. Your account is ready.</p>}
      {reset && <p role="status" className="mt-6 rounded-2xl bg-blush px-5 py-4 font-medium">Your new password is saved, and you&apos;re signed in.</p>}
      <p className="mt-4 flex flex-wrap items-center gap-3 text-lg text-ink/80">
        Signed in as {customer.email}.
        <span className="rounded-full border-[1.5px] border-bubblegum bg-blush px-3 py-0.5 text-sm font-semibold text-ink">
          {affiliate ? "Creator account" : "Shopper account"}
        </span>
      </p>

      {affiliate && (
        <section aria-labelledby="creator" className="mt-10 rounded-[2rem] border-[1.5px] border-bubblegum bg-blush/60 p-6 shadow-[0_10px_24px_rgb(36_32_36/0.06),inset_0_1px_rgb(255_255_255/0.5)] md:p-8">
          <h2 id="creator" className="display text-3xl">Your earnings</h2>
          <p className="mt-1 text-ink/75">
            You earn {affiliate.commission}% of every order with your code. Take it out once you have ₹{program.minPayout.toLocaleString("en-IN")}.
          </p>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <CopyField label="Your code" value={affiliate.code} big />
            <div className="grid grid-cols-2 gap-3 text-sm">
              {[
                ["Earned", money.earned === null ? "–" : inr(money.earned)],
                ["Paid so far", inr(money.paid)],
                ["Ready to take out", money.balance === null ? "–" : inr(money.balance)],
                ["Orders with your code", money.stats ? String(money.stats.orders) : "–"],
              ].map(([k, v]) => (
                <div key={k} className="rounded-2xl bg-cream px-3 py-2.5">
                  <p className="text-ink/65">{k}</p>
                  <p className="mt-0.5 text-lg font-bold tabular-nums">{v}</p>
                </div>
              ))}
            </div>
          </div>
          {money.balance !== null && (
            <div className="mt-5" aria-hidden="true">
              <div className="h-2.5 overflow-hidden rounded-full bg-cream">
                <div className="h-full rounded-full bg-bubblegum" style={{ width: `${Math.min(100, program.minPayout ? (money.balance / program.minPayout) * 100 : 100)}%` }} />
              </div>
            </div>
          )}
          <div className="mt-5">
            {affiliate.payoutRequest ? (
              <p className="font-semibold">
                Payout of ₹{affiliate.payoutRequest.amount.toLocaleString("en-IN")} requested. We&apos;ll let you know when it&apos;s sent.
              </p>
            ) : (
              <RequestPayout
                ready={money.balance !== null && money.balance >= program.minPayout && money.balance > 0}
                label={money.balance !== null && money.balance >= program.minPayout && money.balance > 0 ? `Take out ${inr(money.balance)}` : `Take out from ₹${program.minPayout.toLocaleString("en-IN")}`}
              />
            )}
            {money.stats === null && <p className="mt-2 text-sm text-ink/65">Orders and earnings show here once the store is live.</p>}
            <p className="mt-3 text-sm">
              <Link href="/creators" className="font-semibold underline underline-offset-4">
                Your share link and program details
              </Link>
            </p>
          </div>
        </section>
      )}

      <section aria-labelledby="orders" className="mt-12">
        <h2 id="orders" className="text-2xl font-bold tracking-tight">
          Your orders
        </h2>
        {orders && orders.length > 0 ? (
          <ul className="mt-3 divide-y divide-[color-mix(in_srgb,var(--color-ink)_12%,transparent)] border-y border-[color-mix(in_srgb,var(--color-ink)_12%,transparent)]">
            {orders.map((o) => (
              <li key={o.name} className="flex flex-wrap items-center justify-between gap-3 py-4">
                <div>
                  <p className="font-semibold">{o.name}</p>
                  <p className="text-sm text-ink/70">
                    {new Date(o.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}
                    {o.fulfilled && `, ${o.fulfilled}`}
                  </p>
                </div>
                <div className="flex items-center gap-4">
                  <span className="font-semibold tabular-nums">{formatMoney({ amount: o.total, currencyCode: o.currency })}</span>
                  {o.url && (
                    <a href={o.url} className="text-sm font-semibold underline underline-offset-4">
                      Track order
                    </a>
                  )}
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 text-ink/80">
            {orders ? "No orders yet." : ordersNote}{" "}
            <Link href="/#kit" className="underline underline-offset-4">
              Build a pack
            </Link>
            .
          </p>
        )}
      </section>

      <section aria-labelledby="prefs" className="mt-12 space-y-4">
        <h2 id="prefs" className="text-2xl font-bold tracking-tight">
          Settings
        </h2>
        <MarketingToggle initial={customer.marketing} />
        <div className="flex flex-wrap items-center gap-6 pt-2">
          <SignOutButton />
          <DeleteAccount />
        </div>
      </section>
    </div>
  );
}
