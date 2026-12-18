import type { Metadata } from "next";
import { connection } from "next/server";

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s | PUPI admin" },
  robots: { index: false, follow: false },
};

/** The admin area: its own plain shell, without the shop's header, cart or floating patches. */
export default async function AdminRoot({ children }: { children: React.ReactNode }) {
  await connection();
  return <div className="allow-select min-h-svh bg-cream text-ink">{children}</div>;
}
