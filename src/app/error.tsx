"use client";

import { Button } from "@/components/ui/button";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="mx-auto max-w-lg px-4 py-20 text-center">
      <h1 className="font-serif text-4xl">这一页没有串好</h1>
      <p className="mt-3 text-sm text-muted-foreground">出了点问题。可以再试一次。</p>
      <Button className="mt-6" onClick={() => reset()}>再试一次</Button>
    </div>
  );
}
