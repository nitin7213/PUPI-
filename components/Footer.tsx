import Link from "next/link";
import { site } from "@/site.config";
import { Wordmark } from "@/components/ui/Wordmark";
import { policyLinks } from "@/content/policies";
import { CookieSettingsLink } from "@/components/consent/CookieSettingsLink";

export function Footer() {
  const social = Object.entries(site.social).filter(([, url]) => url);
  return (
    <footer className="bg-ink text-cream">
      <div className="wrap pb-8">
        {/* Policies: one quiet line, there when someone looks for it. */}
        <nav
          aria-label="Policies"
          className="flex flex-wrap items-center gap-x-5 gap-y-1 border-b border-cream/15 py-3 text-xs text-cream/55"
        >
          {policyLinks.map((p) => (
            <Link key={p.href} href={p.href} className="py-1 hover:text-cream">
              {p.label}
            </Link>
          ))}
          <CookieSettingsLink />
          {social.map(([name, url]) => (
            <a key={name} href={url} rel="noopener" className="py-1 capitalize hover:text-cream">
              {name}
            </a>
          ))}
          <span className="py-1 sm:ml-auto">
            © {new Date().getFullYear()} {site.business.legalName || site.name}
          </span>
        </nav>

        <p className="display mt-16 max-w-md text-4xl md:text-5xl">{site.tagline}</p>
        <Wordmark className="mt-12 w-full text-bubblegum" />
      </div>
    </footer>
  );
}
