import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { currentAdmin, getAdmins } from "@/lib/admin/session";
import { LoginForm } from "@/components/admin/AuthForms";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage() {
  if (!(await getAdmins()).length) redirect("/admin/setup");
  if (await currentAdmin()) redirect("/admin");
  return (
    <main className="grid min-h-svh place-items-center px-5 py-16">
      <div className="w-full max-w-sm">
        <p className="text-3xl font-extrabold tracking-tight">PUPI</p>
        <h1 className="display mt-6 text-4xl">Admin sign in</h1>
        <div className="mt-8">
          <LoginForm />
        </div>
      </div>
    </main>
  );
}
