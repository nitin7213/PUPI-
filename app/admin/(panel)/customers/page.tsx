import type { Metadata } from "next";
import { listCustomers } from "@/lib/customers";
import { listAffiliates } from "@/lib/affiliates";
import { googleConfig } from "@/lib/google";
import { emailConfig, testMode } from "@/lib/email";
import { getShopifyConfig } from "@/lib/shopify/config";
import { siteOrigin } from "@/lib/server/origin";
import { Card, PageTitle } from "@/components/admin/ui";
import { CustomersList, EmailSetup, GoogleSetup } from "@/components/admin/CustomersEditor";

export const metadata: Metadata = { title: "Customers" };

export default async function CustomersPage() {
  const [customers, google, cfg, origin, email, affiliates] = await Promise.all([listCustomers(), googleConfig(), getShopifyConfig(), siteOrigin(), emailConfig(), listAffiliates()]);
  return (
    <>
      <PageTitle
        title="Customers"
        intro="Shoppers who created an account on the site. They sign in from the person icon in the shop's header (or yoursite/account)."
      />
      <div className="space-y-6">
        <Card
          title={`${customers.length} ${customers.length === 1 ? "account" : "accounts"}`}
          description={
            cfg.adminConfigured
              ? "New accounts are also added to your Shopify customers, tagged pupi-website."
              : "Connect Shopify's admin key to also add new accounts to your Shopify customers."
          }
          actions={
            customers.length > 0 && (
              <a href="/admin/customers-export" className="text-sm font-semibold underline underline-offset-4">
                Download as a spreadsheet (CSV)
              </a>
            )
          }
        >
          <CustomersList customers={customers} creators={affiliates.map((a) => a.email)} />
        </Card>
        <EmailSetup provider={email.provider} hasKey={email.hasKey} fromEmail={email.fromEmail} fromName={email.fromName} testMode={testMode()} />
        <GoogleSetup clientId={google.clientId} hasSecret={Boolean(google.clientSecret)} callback={`${origin}/account/google/callback`} origin={origin} />
      </div>
    </>
  );
}
