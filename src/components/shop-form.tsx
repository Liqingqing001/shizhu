"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

export function ShopForm({
  onSubmit,
  initial,
  saved,
}: {
  onSubmit: (formData: FormData) => Promise<{ error?: string } | void>;
  initial: { artisanName: string; name: string; location: string; bio: string };
  saved: boolean;
}) {
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  return (
    <form
      className="grid gap-4 rounded-3xl bg-card p-5 ring-1 ring-foreground/10"
      onSubmit={async (event) => {
        event.preventDefault();
        setPending(true);
        setError("");
        const result = await onSubmit(new FormData(event.currentTarget));
        setPending(false);
        if (result?.error) setError(result.error);
      }}
    >
      {saved ? <p className="text-sm text-secondary">已保存。</p> : null}
      {error ? <p className="rounded-xl bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p> : null}
      <label className="grid gap-1 text-sm">
        你的名字
        <Input name="artisanName" required defaultValue={initial.artisanName} />
      </label>
      <label className="grid gap-1 text-sm">
        店名
        <Input name="name" required defaultValue={initial.name} />
      </label>
      <label className="grid gap-1 text-sm">
        城市
        <Input name="location" defaultValue={initial.location} />
      </label>
      <label className="grid gap-1 text-sm">
        简介
        <Textarea name="bio" defaultValue={initial.bio} rows={4} />
      </label>
      <Button type="submit" disabled={pending}>{pending ? "保存中…" : "保存资料"}</Button>
    </form>
  );
}
