import type { Metadata } from "next";
import Link from "next/link";
import { currentCustomer } from "@/lib/customers";
import { googleConfig } from "@/lib/google";
import { getShopifyConfig } from "@/lib/shopify/config";
import { ordersForEmail, type CustomerOrder } from "@/lib/shopify/admin";
import { formatMoney } from "@/lib/format";
import { AccountForms } from "@/components/account/AccountForms";
import { currentAdmin } from "@/lib/admin/session";
import { SignOutButton as AdminSignOut } from "@/components/admin/SignOutButton";
import { DeleteAccount, MarketingToggle, SignOutButton } from "@/components/account/AccountActions";

export const metadata: Metadata = { title: "Your account", robots: { index: false } };

const ERRORS: Record<string, string> = {
  google: "Google sign-in didn't finish. Try again.",
  "google-off": "Google sign-in isn't switched on yet. Use your email instead.",
};

export default async function AccountPage({ searchParams }: { searchParams: Promise<{ error?: string; welcome?: string; deleted?: string; tab?: string; reset?: string }> }) {
  const { error, welcome, deleted, tab, reset } = await searchParams;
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
        <AccountForms google={google} initialTab={tab === "signup" ? "signup" : "signin"} />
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

  return (
    <div className="wrap max-w-3xl py-16 md:py-24">
      <h1 className="display text-[clamp(2.5rem,6vw,5rem)]">{first ? `Hi, ${first}.` : "Your account"}</h1>
      {welcome && <p role="status" className="mt-6 rounded-2xl bg-blush px-5 py-4 font-medium">Welcome to PUPI. Your account is ready.</p>}
      {reset && <p role="status" className="mt-6 rounded-2xl bg-blush px-5 py-4 font-medium">Your new password is saved, and you&apos;re signed in.</p>}
      <p className="mt-4 text-lg text-ink/80">Signed in as {customer.email}.</p>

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
