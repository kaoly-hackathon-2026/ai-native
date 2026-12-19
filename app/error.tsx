"use client";

import { useEffect } from "react";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { PageHeader } from "@/components/ui/PageHeader";

/** A screen that breaks says so and can be tried again: never a blank page. */
export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => console.error(error), [error]);
  return (
    <div className="flex min-h-dvh flex-col bg-linear-to-b from-surface to-line">
      <PageHeader />
      <main role="alert" className="stagger flex flex-1 flex-col items-center justify-center gap-5 px-5 pb-28 text-center">
        <h1 className="text-4xl font-medium tracking-tight text-balance sm:text-5xl">This page stopped working.</h1>
        <p className="max-w-md text-lg text-pretty text-muted">What was already saved is safe.</p>
        <div className="mt-2 flex flex-wrap justify-center gap-3">
          <Button onClick={reset}>
            <Icon name="replay" />
            Try again
          </Button>
          <ButtonLink look="secondary" href="/app">
            Back to the start
          </ButtonLink>
        </div>
      </main>
    </div>
  );
}
