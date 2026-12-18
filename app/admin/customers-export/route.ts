import { currentAdmin } from "@/lib/admin/session";
import { listCustomers } from "@/lib/customers";

const cell = (v: string) => {
  // Stop spreadsheet apps from running anything typed into a name.
  const safe = /^[=+\-@]/.test(v) ? `'${v}` : v;
  return `"${safe.replace(/"/g, '""')}"`;
};

/** All shopper accounts as a CSV file, for admins only. */
export async function GET() {
  if (!(await currentAdmin())) return new Response("Sign in to the admin first.", { status: 401 });
  const rows = [["Name", "Email", "Signs in with", "Offers by email", "Joined", "Last sign-in"]];
  for (const c of await listCustomers()) {
    rows.push([c.name, c.email, c.methods.join(" + "), c.marketing ? "yes" : "no", c.createdAt, c.lastSignIn ?? ""]);
  }
  const csv = rows.map((r) => r.map(cell).join(",")).join("\r\n");
  return new Response("\uFEFF" + csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="pupi-customers-${new Date().toISOString().slice(0, 10)}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
