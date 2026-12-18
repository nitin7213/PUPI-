import { requireAdmin } from "@/lib/admin/session";
import { storeKind, storeWritable } from "@/lib/server/store";
import { AdminNav } from "@/components/admin/AdminNav";
import { SignOutButton } from "@/components/admin/SignOutButton";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const email = await requireAdmin();
  return (
    <div className="md:flex">
      <AdminNav email={email} />
      <main className="min-w-0 flex-1 px-4 py-8 md:px-8 md:py-10">
        <div className="mx-auto max-w-4xl">
          {/* Always-visible account bar: who's signed in, back to the shop, sign out. */}
          <div className="mb-8 flex flex-wrap items-center justify-end gap-x-4 gap-y-2 text-sm">
            <span className="mr-auto text-ink/60 md:mr-0">
              Signed in as <strong className="font-semibold text-ink">{email}</strong>
            </span>
            <a href="/" className="font-semibold underline underline-offset-4">
              View the shop
            </a>
            <SignOutButton className="inline-flex h-10 cursor-pointer items-center justify-center rounded-full bg-ink px-5 text-sm font-semibold text-cream transition-opacity hover:opacity-90 disabled:opacity-50" />
          </div>
          {!storeWritable && (
            <p className="mb-6 rounded-2xl bg-blush p-4 text-sm leading-relaxed">
              <strong>Saving is off.</strong> This site is hosted without storage. Add a Redis database in your hosting
              dashboard (Vercel: Storage → Upstash Redis), then redeploy.
            </p>
          )}
          {storeWritable && storeKind === "file" && process.env.NODE_ENV === "production" && (
            <p className="mb-6 rounded-2xl bg-blush p-4 text-sm leading-relaxed">
              Settings are saved in a file on this server. That's fine on your own server, but if this site is hosted
              somewhere files reset (like Vercel), connect Redis so nothing is lost.
            </p>
          )}
          {children}
        </div>
      </main>
    </div>
  );
}
