"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { COLORS, MATERIALS } from "@/lib/constants";
import { formatCny } from "@/lib/format";

type Initial = {
  name: string;
  material: string;
  color: string;
  diameterMm: number;
  priceCents: number;
  stock: number;
  imageUrl: string;
};

export function BeadForm({
  onSubmit,
  initial,
  submitLabel,
}: {
  onSubmit: (formData: FormData) => Promise<{ error?: string } | void>;
  initial?: Initial;
  submitLabel: string;
}) {
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [name, setName] = useState(initial?.name ?? "");
  const [material, setMaterial] = useState(initial?.material ?? "玛瑙");
  const [color, setColor] = useState(initial?.color ?? "红");
  const [diameter, setDiameter] = useState(String(initial?.diameterMm ?? 8));
  const [price, setPrice] = useState(initial ? (initial.priceCents / 100).toFixed(2) : "");
  const [stock, setStock] = useState(String(initial?.stock ?? 20));
  const [preview, setPreview] = useState(initial?.imageUrl ?? "");
  const materials = initial && !MATERIALS.includes(initial.material as (typeof MATERIALS)[number])
    ? [initial.material, ...MATERIALS]
    : [...MATERIALS];
  const colors = initial && !COLORS.includes(initial.color as (typeof COLORS)[number])
    ? [initial.color, ...COLORS]
    : [...COLORS];
  const priceCents = Math.round((Number(price) || 0) * 100);

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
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
        {error ? <p className="rounded-xl bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p> : null}
        <label className="grid gap-1 text-sm">
          名字
          <Input name="name" required value={name} onChange={(event) => setName(event.target.value)} placeholder="南红柿子红" />
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="grid gap-1 text-sm">
            材质
            <select name="material" value={material} onChange={(event) => setMaterial(event.target.value)} className="h-10 rounded-lg border bg-card px-3">
              {materials.map((item) => <option key={item}>{item}</option>)}
            </select>
          </label>
          <label className="grid gap-1 text-sm">
            颜色
            <select name="color" value={color} onChange={(event) => setColor(event.target.value)} className="h-10 rounded-lg border bg-card px-3">
              {colors.map((item) => <option key={item}>{item}</option>)}
            </select>
          </label>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <label className="grid gap-1 text-sm">
            直径（mm）
            <Input name="diameterMm" type="number" required min="1" max="30" step="0.5" value={diameter} onChange={(event) => setDiameter(event.target.value)} />
          </label>
          <label className="grid gap-1 text-sm">
            单价（元/颗）
            <Input name="priceYuan" type="number" required min="0" step="0.01" value={price} onChange={(event) => setPrice(event.target.value)} />
          </label>
          <label className="grid gap-1 text-sm">
            库存
            <Input name="stock" type="number" required min="0" step="1" value={stock} onChange={(event) => setStock(event.target.value)} />
          </label>
        </div>
        <label className="grid gap-1 text-sm">
          照片
          <Input
            name="image"
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            required={!initial}
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (!file) return;
              setPreview(URL.createObjectURL(file));
            }}
          />
          <span className="text-xs text-muted-foreground">JPG、PNG、WebP 或 GIF，小于 3MB。圆形近照最清楚。</span>
        </label>
        <Button type="submit" disabled={pending}>{pending ? "保存中…" : submitLabel}</Button>
      </form>

      <aside className="overflow-hidden rounded-3xl bg-card ring-1 ring-foreground/10">
        <div className="flex aspect-square items-center justify-center bg-[radial-gradient(circle_at_50%_40%,#fffaf3,#f0ddc4)]">
          {preview ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={preview} alt="" className="size-36 rounded-full object-cover shadow-md" />
          ) : (
            <p className="px-6 text-center text-sm text-muted-foreground">照片选好后，这里会按市集卡片的样子预览。</p>
          )}
        </div>
        <div className="space-y-1 p-4">
          <h2 className="font-serif text-xl">{name || "未命名珠子"}</h2>
          <p className="text-sm text-muted-foreground">{material} · {color} · {diameter || "—"}mm</p>
          <p className="pt-2 font-medium text-primary">{formatCny(priceCents)}/颗</p>
          <p className="text-xs text-muted-foreground">库存 {stock || 0}</p>
        </div>
      </aside>
    </div>
  );
}
