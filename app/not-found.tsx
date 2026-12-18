import Link from "next/link";

export default function NotFound() {
  return (
    <div className="wrap flex min-h-[60svh] flex-col items-start justify-center gap-6 py-20">
      <h1 className="display text-[clamp(2.5rem,7vw,6rem)]">This page isn't here.</h1>
      <p className="text-xl">The link may be old or mistyped.</p>
      <Link href="/" className="btn btn-ink">
        Go to the homepage
      </Link>
    </div>
  );
}
