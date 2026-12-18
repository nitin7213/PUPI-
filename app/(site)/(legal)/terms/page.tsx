import { PolicyPage, policyMetadata } from "@/components/legal/PolicyPage";

export const metadata = policyMetadata("terms");

export default function Page() {
  return <PolicyPage slug="terms" />;
}
