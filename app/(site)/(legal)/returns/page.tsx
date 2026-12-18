import { PolicyPage, policyMetadata } from "@/components/legal/PolicyPage";

export const metadata = policyMetadata("returns");

export default function Page() {
  return <PolicyPage slug="returns" />;
}
