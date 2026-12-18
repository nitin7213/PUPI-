import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getAdmins } from "@/lib/admin/session";
import { storeKind, storeWritable } from "@/lib/server/store";
import { SetupForm } from "@/components/admin/AuthForms";

export const metadata: Metadata = { title: "Set up" };

/** First run: whoever sets up the site creates the first admin account. */
export default async function SetupPage() {
  if ((await getAdmins()).length) redirect("/admin/login");
  const hosted = storeKind === "redis" || Boolean(process.env.VERCEL);
  const secretMissing = hosted && !(process.env.APP_SECRET && process.env.APP_SECRET.length >= 32);
  return (
    <main className="grid min-h-svh place-items-center px-5 py-16">
      <div className="w-full max-w-md">
        <p className="text-3xl font-extrabold tracking-tight">PUPI</p>
        <h1 className="display mt-6 text-4xl">Set up your admin</h1>
        <p className="mt-3 leading-relaxed text-ink/75">
          Create the account you'll use to run the shop: products, prices, stock, creators, policies and Shopify.
        </p>
        {!storeWritable ? (
          <p className="mt-8 rounded-2xl bg-blush p-4 text-sm leading-relaxed">
            This site is hosted without storage, so nothing can be saved yet. In your hosting dashboard, add a Redis
            database (on Vercel: Storage → Upstash Redis) and set <strong>APP_SECRET</strong>, then reload this page.
          </p>
        ) : secretMissing ? (
          <p className="mt-8 rounded-2xl bg-blush p-4 text-sm leading-relaxed">
            Set <strong>APP_SECRET</strong> in your hosting settings to a random value of at least 32 characters, then
            redeploy and reload this page.
          </p>
        ) : (
          <div className="mt-8">
            <SetupForm needsKey={Boolean(process.env.APP_SECRET)} />
          </div>
        )}
      </div>
    </main>
  );
}
