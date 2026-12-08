import Link from "next/link";
import { CreateGroupForm } from "@/components/create-group-form";
import { GiftIllustration, Snow } from "@/components/snow";
import { PageShell } from "@/components/site-header";

export default function CreatePage() {
  return (
    <PageShell>
      <Snow />
      <section className="form-page">
        <Link className="back-link" href="/">← Back to home</Link>
        <div className="form-page-heading">
          <div>
            <span className="eyebrow">Your own little tradition</span>
            <h1>Let&apos;s make it <span>merry.</span></h1>
            <p>Just a few details, then your group is ready to go.</p>
          </div>
          <GiftIllustration className="form-art" />
        </div>
        <CreateGroupForm />
      </section>
    </PageShell>
  );
}
