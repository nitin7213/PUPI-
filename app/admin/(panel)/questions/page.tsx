import type { Metadata } from "next";
import { getSettings } from "@/lib/settings/server";
import { PageTitle } from "@/components/admin/ui";
import { QuestionsEditor } from "@/components/admin/QuestionsEditor";

export const metadata: Metadata = { title: "Questions" };

export default async function QuestionsPage() {
  const { content } = await getSettings();
  return (
    <>
      <PageTitle title="Questions" intro="The “Questions? We've got you.” section. They show in this order." />
      <QuestionsEditor initial={content.faqs.map(({ q, a }) => ({ q, a }))} />
    </>
  );
}
