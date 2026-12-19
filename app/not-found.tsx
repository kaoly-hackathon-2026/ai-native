import type { Metadata } from "next";
import { ButtonLink } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { PageHeader } from "@/components/ui/PageHeader";
import { Snowflake } from "@/components/ui/Snowflake";

export const metadata: Metadata = { title: "Page not found · coldflow.ai" };

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col bg-linear-to-b from-surface to-line">
      <PageHeader />
      <main className="stagger flex flex-1 flex-col items-center justify-center gap-5 px-5 pb-28 text-center">
        <Snowflake size={88} gather />
        <h1 className="text-4xl font-medium tracking-tight text-balance sm:text-5xl">We can&apos;t find this page.</h1>
        <p className="max-w-md text-lg text-pretty text-muted">The link may be incomplete.</p>
        <ButtonLink href="/app" className="mt-2">
          Back to the start
          <Icon name="arrow" />
        </ButtonLink>
      </main>
    </div>
  );
}
