"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { logoutAction } from "@/app/admin/actions";

const links = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/shopify", label: "Shopify" },
  { href: "/admin/pack", label: "Pack & prices" },
  { href: "/admin/stock", label: "Stock" },
  { href: "/admin/customers", label: "Customers" },
  { href: "/admin/banner", label: "Banner" },
  { href: "/admin/creators", label: "Creators" },
  { href: "/admin/questions", label: "Questions" },
  { href: "/admin/policies", label: "Policies" },
  { href: "/admin/store", label: "Store details" },
  { href: "/admin/admins", label: "Admins" },
];

export function AdminNav({ email }: { email: string }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const current = links.find((l) => (l.href === "/admin" ? path === l.href : path.startsWith(l.href)));
  return (
    <aside className="border-b border-[color-mix(in_srgb,var(--color-ink)_12%,transparent)] md:sticky md:top-0 md:h-svh md:w-60 md:shrink-0 md:border-r md:border-b-0">
      <div className="flex items-center justify-between px-4 py-4 md:block md:px-5 md:py-6">
        <Link href="/admin" className="text-2xl font-extrabold tracking-tight">
          PUPI <span className="text-sm font-semibold text-ink/60">admin</span>
        </Link>
        <button type="button" onClick={() => setOpen(!open)} className="rounded-full px-3 py-2 text-sm font-semibold ring-1 ring-ink/20 md:hidden" aria-expanded={open}>
          {open ? "Close" : current?.label ?? "Menu"}
        </button>
      </div>
      <nav aria-label="Admin" className={`${open ? "block" : "hidden"} px-3 pb-4 md:block md:px-3`}>
        <ul className="space-y-0.5">
          {links.map((l) => {
            const active = l === current;
            return (
              <li key={l.href}>
                <Link
                  href={l.href}
                  onClick={() => setOpen(false)}
                  aria-current={active ? "page" : undefined}
                  className={`block rounded-xl px-3 py-2.5 font-medium transition-colors ${active ? "bg-ink text-cream" : "hover:bg-blush"}`}
                >
                  {l.label}
                </Link>
              </li>
            );
          })}
        </ul>
        <div className="mt-6 space-y-2 border-t border-[color-mix(in_srgb,var(--color-ink)_12%,transparent)] px-3 pt-4 text-sm">
          <a href="/" target="_blank" className="block font-semibold underline underline-offset-4">
            View the shop
          </a>
          <p className="truncate text-ink/60">{email}</p>
          <form action={logoutAction}>
            <button className="cursor-pointer font-semibold underline underline-offset-4">Sign out</button>
          </form>
        </div>
      </nav>
    </aside>
  );
}
