"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { absoluteUrl } from "@/lib/base";
import { Link, useRouter } from "@/lib/nav";
import { createOrder, saveDesign } from "@/lib/store";
import { StrandPreview } from "@/components/strand-preview";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { BRACELET_PRESETS, NECKLACE_PRESETS, strandLabel } from "@/lib/constants";
import { formatCny, strandLength } from "@/lib/format";
import type { CatalogBead, CurrentUser, DesignView, StrandBead, StrandType } from "@/lib/types";

const DRAFT_KEY = "shizhu-draft-v1";

function readDraft(): { items?: StrandBead[]; type?: StrandType; targetCm?: number; title?: string } | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(DRAFT_KEY);
    if (!raw) return null;
    const draft = JSON.parse(raw) as { items?: StrandBead[]; type?: StrandType; targetCm?: number; title?: string };
    return Array.isArray(draft.items) ? draft : null;
  } catch {
    return null;
  }
}

function beadFromCatalog(bead: CatalogBead, key: string): StrandBead {
  return {
    key,
    beadId: bead.id,
    name: bead.name,
    material: bead.material,
    color: bead.color,
    diameterMm: bead.diameterMm,
    priceCents: bead.priceCents,
    imageUrl: bead.imageUrl,
    shopId: bead.shopId,
    shopName: bead.shopName,
  };
}

export function Designer({
  catalog,
  initial,
  presetBeadId,
  user,
}: {
  catalog: CatalogBead[];
  initial: DesignView | null;
  presetBeadId?: string;
  user: CurrentUser | null;
}) {
  const router = useRouter();
  const preset = catalog.find((bead) => bead.id === presetBeadId);
  const draft = initial || preset ? null : readDraft();
  const keyRef = useRef(0);
  const [type, setType] = useState<StrandType>(initial?.type ?? (draft?.type === "necklace" ? "necklace" : "bracelet"));
  const [targetCm, setTargetCm] = useState(initial ? initial.targetMm / 10 : draft?.targetCm ?? 16);
  const [title, setTitle] = useState(initial?.title ?? draft?.title ?? "");
  const [items, setItems] = useState<StrandBead[]>(() => {
    if (initial) return initial.items.map((item, index) => ({ ...item, key: `${item.beadId}-${index}` }));
    if (preset) return [beadFromCatalog(preset, `${preset.id}-0`)];
    return draft?.items ?? [];
  });
  const [designId, setDesignId] = useState(initial?.id ?? "");
  const [shareToken, setShareToken] = useState(initial?.shareToken ?? "");
  const [dirty, setDirty] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [orderOpen, setOrderOpen] = useState(false);
  const [shopFilter, setShopFilter] = useState(initial?.shopId ?? preset?.shopId ?? "");
  const [materialFilter, setMaterialFilter] = useState("");
  const [query, setQuery] = useState("");
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    if (initial || designId) return;
    sessionStorage.setItem(DRAFT_KEY, JSON.stringify({ items, type, targetCm, title }));
  }, [initial, designId, items, type, targetCm, title]);

  const targetMm = Math.round(targetCm * 10 * 10) / 10;
  const usedMm = strandLength(items);
  const total = items.reduce((sum, item) => sum + item.priceCents, 0);
  const ratio = targetMm > 0 ? usedMm / targetMm : 0;
  const average = items.length ? usedMm / items.length : 8;
  const approxCount = Math.max(0, Math.floor(targetMm / average));
  const presets = type === "bracelet" ? BRACELET_PRESETS : NECKLACE_PRESETS;
  const materials = useMemo(() => [...new Set(catalog.map((bead) => bead.material))], [catalog]);
  const shops = useMemo(() => {
    const map = new Map<string, string>();
    for (const bead of catalog) map.set(bead.shopId, bead.shopName);
    return [...map.entries()];
  }, [catalog]);
  const visible = catalog.filter((bead) => {
    if (shopFilter && bead.shopId !== shopFilter) return false;
    if (materialFilter && bead.material !== materialFilter) return false;
    if (query && !`${bead.name}${bead.color}${bead.material}`.includes(query.trim())) return false;
    return true;
  });
  const stockIssues = Object.values(
    items.reduce<Record<string, { name: string; count: number; stock: number }>>((acc, item) => {
      const bead = catalog.find((entry) => entry.id === item.beadId);
      const current = acc[item.beadId] ?? { name: item.name, count: 0, stock: bead?.stock ?? 0 };
      current.count += 1;
      acc[item.beadId] = current;
      return acc;
    }, {}),
  ).filter((item) => item.count > item.stock);

  function mark(next: StrandBead[]) {
    setItems(next);
    setDirty(true);
    setMessage("");
  }

  function nextKey(id: string) {
    keyRef.current += 1;
    return `${id}-${keyRef.current}`;
  }

  function add(bead: CatalogBead) {
    if (items.length && items[0].shopId !== bead.shopId) {
      setError(`这条正在用${items[0].shopName}的珠子。想换一家，先清空。`);
      return;
    }
    setError("");
    if (!shopFilter) setShopFilter(bead.shopId);
    mark([...items, beadFromCatalog(bead, nextKey(bead.id))]);
  }

  function fill() {
    const last = items[items.length - 1];
    if (!last) {
      setError("先点一颗珠子，再按长度排满。");
      return;
    }
    const next = [...items];
    let used = strandLength(next);
    let guard = 0;
    while (used + last.diameterMm <= targetMm + 0.4 && guard < 100) {
      next.push({ ...last, key: nextKey(last.beadId) });
      used += last.diameterMm;
      guard += 1;
    }
    if (next.length === items.length) {
      setError("再加一颗就会超出长度。");
      return;
    }
    setError("");
    mark(next);
  }

  function switchType(next: StrandType) {
    setType(next);
    setTargetCm(next === "bracelet" ? 16 : 45);
    setDirty(true);
    setMessage("");
  }

  function onSave() {
    setError("");
    startTransition(async () => {
      const result = await saveDesign({
        id: designId || undefined,
        title,
        type,
        targetMm,
        beadIds: items.map((item) => item.beadId),
      });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setDesignId(result.id);
      setShareToken(result.shareToken);
      setDirty(false);
      setMessage("设计已保存");
      sessionStorage.removeItem(DRAFT_KEY);
      router.replace(`/design?id=${result.id}`);
    });
  }

  async function copyLink() {
    if (!shareToken) return;
    const url = absoluteUrl(`/s/${shareToken}`);
    try {
      await navigator.clipboard.writeText(url);
      setMessage("分享链接已复制。它只在这台浏览器里打得开。");
    } catch {
      setMessage(url);
    }
  }

  function openOrder() {
    if (!user) {
      setError("登录顾客账号后，就能把这串交给匠人。");
      return;
    }
    if (user.role !== "customer") {
      setError("提交订单请使用顾客账号。现在可以先把设计试出来。");
      return;
    }
    if (!items.length) {
      setError("先串上珠子。");
      return;
    }
    setOrderOpen(true);
  }

  function submitOrder(formData: FormData) {
    setError("");
    startTransition(async () => {
      let id = designId;
      if (!id || dirty) {
        const saved = await saveDesign({
          id: id || undefined,
          title,
          type,
          targetMm,
          beadIds: items.map((item) => item.beadId),
        });
        if (!saved.ok) {
          setError(saved.error);
          return;
        }
        id = saved.id;
        setDesignId(saved.id);
        setShareToken(saved.shareToken);
        setDirty(false);
        sessionStorage.removeItem(DRAFT_KEY);
        router.replace(`/design?id=${saved.id}`);
      }
      const result = await createOrder({
        designId: id,
        contactName: String(formData.get("contactName") ?? ""),
        contactPhone: String(formData.get("contactPhone") ?? ""),
        contactWechat: String(formData.get("contactWechat") ?? ""),
        note: String(formData.get("note") ?? ""),
      });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setOrderOpen(false);
      router.push(`/me/orders/${result.orderId}`);
    });
  }

  const center = (
    <div className="text-center">
      <div className="font-serif text-2xl">{targetCm} cm</div>
      <div className="text-sm text-muted-foreground">{items.length} 颗</div>
      <div className="mt-1 font-medium text-primary">{formatCny(total)}</div>
    </div>
  );

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,420px)_minmax(0,1fr)]">
      <section className="space-y-4 lg:sticky lg:top-20">
        <div className="overflow-hidden rounded-[2rem] bg-[radial-gradient(circle_at_50%_42%,#fffaf3,#f0ddc4)] p-4 ring-1 ring-foreground/10">
          {items.length === 0 ? (
            <div className="flex aspect-square items-center justify-center text-center text-sm text-muted-foreground">
              <p>
                点右边的珠子
                <br />
                开始串一条{strandLabel(type)}
              </p>
            </div>
          ) : (
            <StrandPreview beads={items} type={type} targetMm={targetMm} center={type === "bracelet" ? center : undefined} />
          )}
        </div>
        {type === "necklace" && items.length > 0 ? (
          <p className="text-center text-sm text-muted-foreground">
            {items.length} 颗 · {formatCny(total)} · 项链可以横向滑动查看
          </p>
        ) : null}

        <div className="space-y-4 rounded-3xl bg-card p-4 ring-1 ring-foreground/10">
          <div className="grid grid-cols-2 gap-2">
            {(["bracelet", "necklace"] as const).map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => switchType(value)}
                className={`h-10 rounded-full text-sm ${type === value ? "bg-primary text-primary-foreground" : "bg-muted"}`}
              >
                {strandLabel(value)}
              </button>
            ))}
          </div>
          <div>
            <div className="mb-2 flex items-center justify-between text-sm">
              <span>{type === "bracelet" ? "手腕周长" : "项链长度"}</span>
              <span className="text-muted-foreground">{type === "bracelet" ? "内周，通常比手腕大半指" : "含吊坠位的总长"}</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {presets.map((value) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => {
                    setTargetCm(value);
                    setDirty(true);
                  }}
                  className={`rounded-full px-3 py-1 text-sm ${targetCm === value ? "bg-secondary text-secondary-foreground" : "bg-muted"}`}
                >
                  {value} cm
                </button>
              ))}
            </div>
            <label className="mt-3 flex items-center gap-2 text-sm">
              自定义
              <Input
                type="number"
                min={type === "bracelet" ? 12 : 30}
                max={type === "bracelet" ? 24 : 90}
                step="0.5"
                value={targetCm}
                onChange={(event) => {
                  setTargetCm(Number(event.target.value));
                  setDirty(true);
                }}
                className="w-28"
              />
              cm
            </label>
          </div>

          <div className="grid grid-cols-3 gap-2 text-center">
            <Stat label="颗数" value={`${items.length}`} />
            <Stat label="已串" value={`${usedMm.toFixed(0)} mm`} />
            <Stat label="总价" value={formatCny(total)} />
          </div>
          <div>
            <div className="mb-1 flex justify-between text-xs text-muted-foreground">
              <span>目标 {targetMm.toFixed(0)} mm</span>
              <span>{ratio > 1 ? `超出 ${(usedMm - targetMm).toFixed(0)} mm` : `还差 ${Math.max(targetMm - usedMm, 0).toFixed(0)} mm`}</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-muted">
              <div
                className={`h-full rounded-full ${ratio > 1.02 ? "bg-destructive" : "bg-primary"}`}
                style={{ width: `${Math.min(ratio, 1) * 100}%` }}
              />
            </div>
            <p className="mt-2 text-xs leading-5 text-muted-foreground">
              按现在这些珠子的平均直径，大约能串 {approxCount} 颗。现有 {items.length} 颗。
              {items[0] ? ` 匠人：${items[0].shopName}。` : ""}
            </p>
          </div>
          {stockIssues.length ? (
            <p className="rounded-xl bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {stockIssues.map((item) => `${item.name} 要用 ${item.count} 颗，库存 ${item.stock}`).join("；")}
            </p>
          ) : null}
          {error ? (
            <p className="rounded-xl bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {error}{" "}
              {!user && error.includes("登录") ? (
                <Link href="/login?next=/design" className="underline">
                  去登录
                </Link>
              ) : null}
            </p>
          ) : null}
          {message ? <p className="text-sm text-secondary">{message}</p> : null}
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" onClick={fill} disabled={pending}>
              按长度排满
            </Button>
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                mark([]);
                setShopFilter("");
              }}
              disabled={!items.length || pending}
            >
              清空
            </Button>
          </div>
          <label className="block text-sm">
            设计名称
            <Input
              value={title}
              placeholder={type === "necklace" ? "例如：柿子红长链" : "例如：豆青日常"}
              onChange={(event) => {
                setTitle(event.target.value);
                setDirty(true);
              }}
              className="mt-1"
            />
          </label>
          <div className="grid gap-2 sm:grid-cols-3">
            <Button type="button" onClick={onSave} disabled={pending || !items.length}>
              {pending ? "保存中…" : dirty && designId ? "更新设计" : "保存设计"}
            </Button>
            <Button type="button" variant="outline" onClick={copyLink} disabled={!shareToken || dirty}>
              复制链接
            </Button>
            <Button type="button" variant="secondary" onClick={openOrder} disabled={pending || !items.length}>
              交给匠人
            </Button>
          </div>
          {shareToken ? (
            <p className="break-all text-xs text-muted-foreground">
              分享链接只在这台浏览器有效 {dirty ? "（先保存再分享最新一版）" : ""}：/s/{shareToken}
            </p>
          ) : (
            <p className="text-xs text-muted-foreground">保存之后会得到一条可以转发的链接。</p>
          )}
        </div>
      </section>

      <section className="space-y-4">
        <div className="rounded-3xl bg-card p-4 ring-1 ring-foreground/10">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-serif text-xl">这一串</h2>
            <span className="text-sm text-muted-foreground">{items.length ? "左右移动可以换顺序" : "还是空的"}</span>
          </div>
          {items.length ? (
            <div className="flex gap-3 overflow-x-auto pb-2">
              {items.map((item, index) => (
                <div key={item.key} className="w-[4.75rem] shrink-0 text-center">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={item.imageUrl} alt="" className="mx-auto size-16 rounded-full shadow-sm" />
                  <p className="mt-1 truncate text-xs">{item.name}</p>
                  <div className="mt-1 flex justify-center gap-1">
                    <IconButton label="向前" disabled={index === 0} onClick={() => {
                      const copy = [...items];
                      const [moved] = copy.splice(index, 1);
                      copy.splice(index - 1, 0, moved);
                      mark(copy);
                    }}>
                      <ChevronLeft className="size-3.5" />
                    </IconButton>
                    <IconButton label="拿下" onClick={() => mark(items.filter((entry) => entry.key !== item.key))}>
                      <X className="size-3.5" />
                    </IconButton>
                    <IconButton label="向后" disabled={index === items.length - 1} onClick={() => {
                      const copy = [...items];
                      const [moved] = copy.splice(index, 1);
                      copy.splice(index + 1, 0, moved);
                      mark(copy);
                    }}>
                      <ChevronRight className="size-3.5" />
                    </IconButton>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">从下面挑珠子。同一条只能用一位匠人的珠子，订单才会交到同一个人手里。</p>
          )}
        </div>

        <div className="rounded-3xl bg-card p-4 ring-1 ring-foreground/10">
          <div className="mb-3 flex flex-col gap-3 sm:flex-row">
            <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="搜珠子名字、颜色、材质" />
            <select value={shopFilter} onChange={(event) => setShopFilter(event.target.value)} className="h-10 rounded-lg border bg-card px-3 text-sm">
              <option value="">全部匠人</option>
              {shops.map(([id, name]) => (
                <option key={id} value={id}>{name}</option>
              ))}
            </select>
            <select value={materialFilter} onChange={(event) => setMaterialFilter(event.target.value)} className="h-10 rounded-lg border bg-card px-3 text-sm">
              <option value="">全部材质</option>
              {materials.map((material) => (
                <option key={material} value={material}>{material}</option>
              ))}
            </select>
          </div>
          {visible.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">没有符合的珠子。</p>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
              {visible.map((bead) => {
                const locked = items.length > 0 && items[0].shopId !== bead.shopId;
                return (
                  <button
                    key={bead.id}
                    type="button"
                    onClick={() => add(bead)}
                    className={`rounded-2xl p-3 text-left ring-1 ring-foreground/10 transition hover:ring-primary/50 ${locked ? "opacity-50" : ""}`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={bead.imageUrl} alt="" className="mx-auto size-16 rounded-full shadow-sm" />
                    <p className="mt-2 truncate text-sm">{bead.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {bead.diameterMm}mm · {formatCny(bead.priceCents)}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">{bead.shopName} · 库存 {bead.stock}</p>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </section>

      <Dialog open={orderOpen} onOpenChange={setOrderOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>交给{items[0]?.shopName ?? "匠人"}</DialogTitle>
            <DialogDescription>
              {strandLabel(type)} · {items.length} 颗 · {formatCny(total)}。这里只记下订单，不收款。
            </DialogDescription>
          </DialogHeader>
          <form action={submitOrder} className="grid gap-3">
            {error ? <p className="rounded-xl bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p> : null}
            <label className="grid gap-1 text-sm">
              怎么称呼
              <Input name="contactName" required defaultValue={user?.name ?? ""} placeholder="苏小满" />
            </label>
            <label className="grid gap-1 text-sm">
              手机
              <Input name="contactPhone" required inputMode="tel" placeholder="13800001111" />
            </label>
            <label className="grid gap-1 text-sm">
              微信
              <Input name="contactWechat" placeholder="选填" />
            </label>
            <label className="grid gap-1 text-sm">
              给匠人的话
              <Textarea name="note" placeholder="手围、松紧、想什么时候取" />
            </label>
            <Button type="submit" disabled={pending}>
              {pending ? "提交中…" : "提交订单"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-muted/70 px-2 py-2">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="mt-1 text-sm font-medium">{value}</div>
    </div>
  );
}

function IconButton({
  children,
  label,
  onClick,
  disabled,
}: {
  children: React.ReactNode;
  label: string;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="inline-flex size-6 items-center justify-center rounded-full bg-muted disabled:opacity-30"
    >
      {children}
    </button>
  );
}
