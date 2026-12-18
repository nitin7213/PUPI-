import type { Metadata } from "next";
import { currentAdmin, getAdmins } from "@/lib/admin/session";
import { PageTitle } from "@/components/admin/ui";
import { AdminsEditor } from "@/components/admin/AdminsEditor";

export const metadata: Metadata = { title: "Admins" };

export default async function AdminsPage() {
  const me = (await currentAdmin())!;
  const admins = (await getAdmins()).map((a) => ({ email: a.email, createdAt: a.createdAt }));
  return (
    <>
      <PageTitle title="Admins" intro="People who can sign in here. Every admin can change everything." />
      <AdminsEditor admins={admins} me={me} />
    </>
  );
}
