import type { Metadata } from "next";
import { FeedbackForm } from "@/components/Feedback";
import { LegalPage } from "@/components/landing/Legal";

export const metadata: Metadata = {
  title: "Feedback · TokenCraft",
  description: "Found a bug or have an idea for TokenCraft? Send it straight to the person who builds it.",
};

export default function FeedbackPage() {
  return (
    <LegalPage
      stamp={false}
      title="Send feedback"
      intro={<p>Found a bug, got stuck, or have an idea? It comes straight to me, and I read every message.</p>}
    >
      <div className="rounded-dialog bg-raised p-6 shadow-ring sm:p-8">
        <FeedbackForm />
      </div>
    </LegalPage>
  );
}
