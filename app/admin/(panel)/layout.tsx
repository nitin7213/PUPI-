import { requireAdmin } from "@/lib/admin/session";
import { storeKind, storeWritable } from "@/lib/server/store";
import { AdminNav } from "@/components/admin/AdminNav";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const email = await requireAdmin();
  return (
    <div className="md:flex">
      <AdminNav email={email} />
      <main className="min-w-0 flex-1 px-4 py-8 md:px-8 md:py-10">
        <div className="mx-auto max-w-4xl">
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
