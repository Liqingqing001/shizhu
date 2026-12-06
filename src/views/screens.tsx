"use client";

import { useEffect, useState } from "react";
import { ArtisanNav } from "@/components/artisan-nav";
import { LoginForm, RegisterForm } from "@/components/auth-forms";
import { BeadCard } from "@/components/bead-card";
import { BeadForm } from "@/components/bead-form";
import { DeleteBeadButton } from "@/components/delete-bead-button";
import { Designer } from "@/components/designer";
import { OrderActions } from "@/components/order-actions";
import { OrderPanel } from "@/components/order-panel";
import { ShopForm } from "@/components/shop-form";
import { StrandPreview } from "@/components/strand-preview";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Link, navigate } from "@/lib/nav";
import { COLORS, MATERIALS, SIZE_FILTERS, statusLabel, strandLabel } from "@/lib/constants";
import { formatCny, formatDate, orderCode, safeNext, strandLength } from "@/lib/format";
import {
  cloneDesign,
  createBead,
  deleteDesign,
  getBead,
  getCustomerOrder,
  getDesignByToken,
  getDesignForUser,
  getShop,
  getShopOrder,
  getShopProfile,
  listBeads,
  listCatalog,
  listCustomerOrders,
  listMyDesigns,
  listShopOrders,
  listShops,
  shopStats,
  updateBead,
  updateShop,
  type ShopCard,
} from "@/lib/store";
import type { CatalogBead, CurrentUser, DesignView, OrderView } from "@/lib/types";

function Loading() {
  return <div className="mx-auto max-w-6xl px-4 py-16 text-sm text-muted-foreground">正在拾起珠子…</div>;
}

function Missing() {
  return (
    <div className="mx-auto max-w-lg px-4 py-20 text-center">
      <h1 className="font-serif text-4xl">这颗珠子不在串上</h1>
      <p className="mt-3 text-sm text-muted-foreground">页面不存在，或者只存在于另一台浏览器里。</p>
      <Link href="/beads" className={`${buttonVariants()} mt-6`}>回市集</Link>
    </div>
  );
}

function NeedLogin({ next }: { next: string }) {
  return (
    <div className="mx-auto max-w-lg px-4 py-16 text-center">
      <h1 className="font-serif text-3xl">先登录</h1>
      <p className="mt-2 text-sm text-muted-foreground">账号只存在这台浏览器里。演示密码是 shizhu123。</p>
      <Link href={`/login?next=${encodeURIComponent(next)}`} className={`${buttonVariants()} mt-6`}>去登录</Link>
    </div>
  );
}

function HomeScreen() {
  const [data, setData] = useState<{ beads: CatalogBead[]; shops: ShopCard[]; featured: DesignView | null } | null>(null);
  useEffect(() => {
    Promise.all([listBeads({}), listShops(), getDesignByToken("demo-wanning")]).then(([beads, shops, featured]) => {
      setData({ beads, shops, featured });
    });
  }, []);
  if (!data) return <Loading />;
  return (
    <div>
      <section className="mx-auto grid max-w-6xl items-center gap-8 px-4 py-10 md:grid-cols-2 md:py-16">
        <div>
          <p className="text-sm text-primary">手串 · 项链 · 按你的尺寸来</p>
          <h1 className="mt-3 font-serif text-4xl leading-tight text-balance md:text-5xl">挑一颗喜欢的，串成自己的一圈。</h1>
          <p className="mt-4 max-w-xl text-base leading-7 text-muted-foreground">
            手艺人把珠子放进店里。你按手腕或项链的长度一颗颗串上去，看着圆形或弧形的预览和价钱，满意了再发给匠人。
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/beads" className={buttonVariants()}>去市集挑珠</Link>
            <Link href="/design" className={buttonVariants({ variant: "outline" })}>打开设计台</Link>
          </div>
        </div>
        <div className="rounded-[2rem] bg-[radial-gradient(circle_at_50%_42%,#fffaf3,#f0ddc4)] p-4 ring-1 ring-foreground/10">
          {data.featured ? (
            <StrandPreview
              beads={data.featured.items}
              type={data.featured.type}
              targetMm={data.featured.targetMm}
              center={<div className="text-center"><div className="font-serif text-xl">{data.featured.title}</div><div className="text-sm text-muted-foreground">{data.featured.shopName}</div></div>}
            />
          ) : (
            <div className="flex aspect-square items-center justify-center text-sm text-muted-foreground">还没有演示设计</div>
          )}
        </div>
      </section>
      <section className="mx-auto grid max-w-6xl gap-4 px-4 pb-12 md:grid-cols-3">
        {[
          ["01", "挑珠", "按匠人、材质、颜色和尺寸，在市集里把喜欢的留下来。"],
          ["02", "串起来", "手串绕成一圈，项链垂成一道弧。长度和价钱一起变。"],
          ["03", "交给匠人", "留下称呼和电话。订单状态只在这台浏览器里更新。"],
        ].map(([index, title, body]) => (
          <article key={index} className="rounded-3xl bg-card p-5 ring-1 ring-foreground/10">
            <p className="text-sm text-primary">{index}</p>
            <h2 className="mt-2 font-serif text-2xl">{title}</h2>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">{body}</p>
          </article>
        ))}
      </section>
      <section className="mx-auto max-w-6xl px-4 pb-12">
        <div className="mb-4 flex items-end justify-between">
          <h2 className="font-serif text-3xl">店里的珠子</h2>
          <Link href="/beads" className="text-sm text-primary">看全部</Link>
        </div>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {data.beads.slice(0, 8).map((bead) => <BeadCard key={bead.id} bead={bead} />)}
        </div>
      </section>
      <section className="mx-auto grid max-w-6xl gap-4 px-4 pb-16 md:grid-cols-2">
        {data.shops.map((shop) => (
          <Link key={shop.id} href={`/shops/${shop.id}`} className="rounded-3xl bg-card p-5 ring-1 ring-foreground/10 hover:ring-primary/40">
            <p className="text-sm text-muted-foreground">{shop.location} · {shop.artisanName}</p>
            <h2 className="mt-1 font-serif text-2xl">{shop.name}</h2>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">{shop.bio}</p>
            <p className="mt-3 text-sm">{shop.beadCount} 颗珠子</p>
          </Link>
        ))}
      </section>
    </div>
  );
}

function BeadsScreen({ search }: { search: URLSearchParams }) {
  const shopId = search.get("shop") ?? "";
  const material = search.get("material") ?? "";
  const color = search.get("color") ?? "";
  const size = search.get("size") ?? "";
  const q = search.get("q") ?? "";
  const [data, setData] = useState<{ beads: CatalogBead[]; shops: ShopCard[] } | null>(null);
  useEffect(() => {
    Promise.all([
      listBeads({ shopId, material, color, size, q }),
      listShops(),
    ]).then(([beads, shops]) => setData({ beads, shops }));
  }, [shopId, material, color, size, q]);
  if (!data) return <Loading />;
  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="font-serif text-4xl">珠子市集</h1>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">先按匠人、材质、颜色和尺寸筛一轮，再点进一颗，把它放进设计台。</p>
      <form
        className="mt-6 grid gap-3 rounded-3xl bg-card p-4 ring-1 ring-foreground/10 md:grid-cols-6"
        onSubmit={(event) => {
          event.preventDefault();
          const params = new URLSearchParams();
          for (const [key, value] of new FormData(event.currentTarget)) params.set(key, String(value));
          navigate(`/beads?${params.toString()}`);
        }}
      >
        <Input name="q" defaultValue={q} placeholder="搜名字" className="md:col-span-2" />
        <select name="shop" defaultValue={shopId} className="h-10 rounded-lg border bg-card px-3 text-sm">
          <option value="">全部匠人</option>
          {data.shops.map((shop) => <option key={shop.id} value={shop.id}>{shop.name}</option>)}
        </select>
        <select name="material" defaultValue={material} className="h-10 rounded-lg border bg-card px-3 text-sm">
          <option value="">全部材质</option>
          {MATERIALS.map((item) => <option key={item}>{item}</option>)}
        </select>
        <select name="color" defaultValue={color} className="h-10 rounded-lg border bg-card px-3 text-sm">
          <option value="">全部颜色</option>
          {COLORS.map((item) => <option key={item}>{item}</option>)}
        </select>
        <select name="size" defaultValue={size} className="h-10 rounded-lg border bg-card px-3 text-sm">
          {SIZE_FILTERS.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
        </select>
        <Button type="submit" className="md:col-span-6 md:w-fit">筛选</Button>
      </form>
      {data.beads.length === 0 ? (
        <p className="py-16 text-center text-sm text-muted-foreground">没有符合的珠子。换个条件，或者在这台浏览器里再上架几颗。</p>
      ) : (
        <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
          {data.beads.map((bead) => <BeadCard key={bead.id} bead={bead} />)}
        </div>
      )}
    </div>
  );
}

function BeadScreen({ id }: { id: string }) {
  const [bead, setBead] = useState<CatalogBead | null | undefined>(undefined);
  useEffect(() => { getBead(id).then(setBead); }, [id]);
  if (bead === undefined) return <Loading />;
  if (!bead) return <Missing />;
  return (
    <div className="mx-auto grid max-w-5xl items-start gap-8 px-4 py-8 md:grid-cols-2">
      <div className="flex aspect-square items-center justify-center rounded-[2rem] bg-[radial-gradient(circle_at_50%_40%,#fffaf3,#f0ddc4)] ring-1 ring-foreground/10">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={bead.imageUrl} alt={bead.name} className="size-56 rounded-full shadow-lg" />
      </div>
      <div>
        <p className="text-sm text-muted-foreground">
          <Link href={`/shops/${bead.shopId}`} className="hover:text-foreground">{bead.shopName}</Link>
          {" · "}{bead.shopLocation} · {bead.artisanName}
        </p>
        <h1 className="mt-2 font-serif text-4xl">{bead.name}</h1>
        <p className="mt-4 font-serif text-3xl text-primary">{formatCny(bead.priceCents)}<span className="text-base text-muted-foreground"> / 颗</span></p>
        <dl className="mt-6 grid grid-cols-2 gap-3 text-sm">
          {[
            ["材质", bead.material],
            ["颜色", bead.color],
            ["直径", `${bead.diameterMm} mm`],
            ["库存", `${bead.stock} 颗`],
          ].map(([label, value]) => (
            <div key={label} className="rounded-2xl bg-card px-3 py-2 ring-1 ring-foreground/10">
              <dt className="text-muted-foreground">{label}</dt>
              <dd className="mt-1">{value}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href={`/design?bead=${bead.id}`} className={buttonVariants()}>用这颗珠子设计</Link>
          <Link href={`/shops/${bead.shopId}`} className={buttonVariants({ variant: "outline" })}>看这家的珠子</Link>
        </div>
      </div>
    </div>
  );
}

function ShopScreen({ id }: { id: string }) {
  const [data, setData] = useState<{ shop: Awaited<ReturnType<typeof getShop>>; beads: CatalogBead[] } | null>(null);
  useEffect(() => {
    Promise.all([getShop(id), listBeads({ shopId: id })]).then(([shop, beads]) => setData({ shop, beads }));
  }, [id]);
  if (!data) return <Loading />;
  if (!data.shop) return <Missing />;
  const shop = data.shop;
  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <p className="text-sm text-muted-foreground">{shop.location || "未填城市"} · {shop.artisanName}</p>
      <h1 className="mt-1 font-serif text-4xl">{shop.name}</h1>
      <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">{shop.bio || "这位手艺人还没写简介。"}</p>
      <div className="mt-6 flex items-center justify-between">
        <h2 className="font-serif text-2xl">店里的珠子</h2>
        <Link href={`/beads?shop=${shop.id}`} className="text-sm text-primary">在市集里筛选</Link>
      </div>
      {data.beads.length === 0 ? <p className="py-12 text-sm text-muted-foreground">店里还没有珠子。</p> : (
        <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">
          {data.beads.map((bead) => <BeadCard key={bead.id} bead={bead} />)}
        </div>
      )}
    </div>
  );
}

function DesignScreen({ id, bead, user }: { id?: string; bead?: string; user: CurrentUser | null }) {
  const [catalog, setCatalog] = useState<CatalogBead[] | null>(null);
  const [initial, setInitial] = useState<DesignView | null | undefined>(undefined);
  useEffect(() => {
    let cancel = false;
    listCatalog().then((rows) => {
      if (!cancel) setCatalog(rows);
    });
    const pending = id && user ? getDesignForUser(id, user.id) : Promise.resolve(null);
    pending.then((design) => {
      if (!cancel) setInitial(design);
    });
    return () => {
      cancel = true;
    };
  }, [id, user]);
  if (!catalog || initial === undefined) return <Loading />;
  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="font-serif text-4xl">串珠设计</h1>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">手串按手腕周长绕成一圈，项链按长度垂成一道弧。珠子照片会按直径排开，价钱跟着颗数走。保存下来的设计只留在这台浏览器。</p>
      <div className="mt-6">
        <Designer catalog={catalog} initial={initial} presetBeadId={bead} user={user} />
      </div>
    </div>
  );
}

function ShareScreen({ token, user }: { token: string; user: CurrentUser | null }) {
  const [design, setDesign] = useState<DesignView | null | undefined>(undefined);
  const [error, setError] = useState("");
  useEffect(() => { getDesignByToken(token).then(setDesign); }, [token]);
  if (design === undefined) return <Loading />;
  if (!design) return <Missing />;
  const owner = user?.id === design.ownerId;
  return (
    <div className="mx-auto grid max-w-5xl items-start gap-8 px-4 py-8 md:grid-cols-2">
      <div className="rounded-[2rem] bg-[radial-gradient(circle_at_50%_42%,#fffaf3,#f0ddc4)] p-4 ring-1 ring-foreground/10">
        <StrandPreview beads={design.items} type={design.type} targetMm={design.targetMm} />
      </div>
      <div>
        <p className="text-sm text-muted-foreground">{strandLabel(design.type)} · {design.shopName}</p>
        <h1 className="mt-2 font-serif text-4xl">{design.title}</h1>
        <p className="mt-3 text-sm text-muted-foreground">{design.items.length} 颗 · 串长 {strandLength(design.items).toFixed(0)} mm · 目标 {design.targetMm.toFixed(0)} mm</p>
        <p className="mt-4 font-serif text-3xl text-primary">{formatCny(design.totalCents)}</p>
        <p className="mt-3 rounded-2xl bg-accent px-3 py-2 text-sm">这条分享只在当前浏览器里打得开，换一台设备就没有了。</p>
        {error ? <p className="mt-3 text-sm text-destructive">{error}</p> : null}
        <ul className="mt-4 space-y-1 text-sm text-muted-foreground">
          {design.items.map((item, index) => <li key={item.key}>{index + 1}. {item.name} · {item.diameterMm}mm</li>)}
        </ul>
        <div className="mt-6 flex flex-wrap gap-3">
          {owner ? <Link href={`/design?id=${design.id}`} className={buttonVariants()}>继续编辑并下单</Link> : (
            <Button
              type="button"
              onClick={async () => {
                const result = await cloneDesign(design.shareToken);
                if ("needLogin" in result) {
                  navigate(`/login?next=${encodeURIComponent(`/s/${design.shareToken}`)}`);
                  return;
                }
                if ("error" in result && result.error) {
                  setError(result.error);
                  return;
                }
                if ("id" in result && result.id) navigate(`/design?id=${result.id}`);
              }}
            >
              按这串再做一条
            </Button>
          )}
          <Link href={`/beads?shop=${design.shopId}`} className={buttonVariants({ variant: "outline" })}>看{design.shopName}的珠子</Link>
        </div>
      </div>
    </div>
  );
}

function MyDesignsScreen({ user }: { user: CurrentUser | null }) {
  const [designs, setDesigns] = useState<DesignView[] | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    if (!user) return;
    listMyDesigns(user.id).then(setDesigns);
  }, [user]);
  if (!user) return <NeedLogin next="/me" />;
  if (!designs) return <Loading />;
  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="flex items-end justify-between gap-3">
        <div>
          <h1 className="font-serif text-4xl">我的设计</h1>
          <p className="mt-2 text-sm text-muted-foreground">保存在这台浏览器里的手串和项链。</p>
        </div>
        <Link href="/design" className="text-sm text-primary">新的一串</Link>
      </div>
      {error ? <p className="mt-4 rounded-xl bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p> : null}
      {designs.length === 0 ? <p className="py-16 text-center text-sm text-muted-foreground">还没有设计。去市集挑几颗珠子吧。</p> : (
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          {designs.map((design) => (
            <article key={design.id} className="overflow-hidden rounded-3xl bg-card ring-1 ring-foreground/10">
              <div className="bg-[radial-gradient(circle_at_50%_42%,#fffaf3,#f0ddc4)] p-3">
                <StrandPreview beads={design.items.slice(0, 40)} type={design.type} targetMm={design.targetMm} />
              </div>
              <div className="space-y-2 p-4">
                <h2 className="font-serif text-2xl">{design.title}</h2>
                <p className="text-sm text-muted-foreground">{strandLabel(design.type)} · {design.shopName} · {design.items.length} 颗 · {formatCny(design.totalCents)}</p>
                <p className="text-xs text-muted-foreground">更新于 {formatDate(design.updatedAt)}</p>
                <div className="flex flex-wrap gap-2 pt-2">
                  <Button nativeButton={false} render={<Link href={`/design?id=${design.id}`} />}>继续编辑</Button>
                  <Button variant="outline" nativeButton={false} render={<Link href={`/s/${design.shareToken}`} />}>分享页</Button>
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={async () => {
                      const result = await deleteDesign(design.id);
                      if (result.error) setError(result.error);
                      else setDesigns(await listMyDesigns(user.id));
                    }}
                  >
                    删除
                  </Button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

function MyOrdersScreen({ user }: { user: CurrentUser | null }) {
  const [orders, setOrders] = useState<OrderView[] | null>(null);
  useEffect(() => { if (user) listCustomerOrders(user.id).then(setOrders); }, [user]);
  if (!user) return <NeedLogin next="/me/orders" />;
  if (!orders) return <Loading />;
  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <h1 className="font-serif text-4xl">我的订单</h1>
      <p className="mt-2 text-sm text-muted-foreground">状态变了也只会出现在这台浏览器。</p>
      {orders.length === 0 ? <p className="py-16 text-center text-sm text-muted-foreground">还没有订单。设计满意后，可以交给匠人。</p> : (
        <ul className="mt-6 space-y-3">
          {orders.map((order) => (
            <li key={order.id}>
              <Link href={`/me/orders/${order.id}`} className="block rounded-3xl bg-card p-4 ring-1 ring-foreground/10 hover:ring-primary/40">
                <div className="flex items-center justify-between gap-3">
                  <h2 className="font-serif text-xl">{order.design.title}</h2>
                  <Badge>{statusLabel(order.status)}</Badge>
                </div>
                <p className="mt-2 text-sm text-muted-foreground">{order.shopName} · {strandLabel(order.design.type)} · {formatCny(order.totalCents)}</p>
                <p className="mt-1 text-xs text-muted-foreground">{orderCode(order.id)} · {formatDate(order.createdAt)}</p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function MyOrderScreen({ id, user }: { id: string; user: CurrentUser | null }) {
  const [order, setOrder] = useState<OrderView | null | undefined>(undefined);
  useEffect(() => { if (user) getCustomerOrder(id, user.id).then(setOrder); }, [id, user]);
  if (!user) return <NeedLogin next={`/me/orders/${id}`} />;
  if (order === undefined) return <Loading />;
  if (!order) return <Missing />;
  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <Link href="/me/orders" className="text-sm text-muted-foreground">返回我的订单</Link>
      <div className="mt-4"><OrderPanel order={order} /></div>
    </div>
  );
}

function ArtisanFrame({ user, children }: { user: CurrentUser; children: React.ReactNode }) {
  const [pending, setPending] = useState(0);
  useEffect(() => {
    if (!user.shop) return;
    shopStats(user.shop.id).then((stats) => setPending(stats.pending));
  }, [user]);
  return (
    <div>
      <ArtisanNav pending={pending} />
      {children}
    </div>
  );
}

function ArtisanHome({ user }: { user: CurrentUser }) {
  const [data, setData] = useState<{ stats: { beads: number; pending: number; lowStock: number }; orders: OrderView[] } | null>(null);
  useEffect(() => {
    if (!user.shop) return;
    Promise.all([shopStats(user.shop.id), listShopOrders(user.shop.id)]).then(([stats, orders]) => setData({ stats, orders }));
  }, [user]);
  if (!user.shop || !data) return <Loading />;
  return (
    <ArtisanFrame user={user}>
      <div className="mx-auto max-w-6xl px-4 py-8">
        <p className="text-sm text-muted-foreground">{user.name}</p>
        <h1 className="font-serif text-4xl">{user.shop.name}</h1>
        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          {[
            ["在售珠子", `${data.stats.beads}`, ""],
            ["待确认订单", `${data.stats.pending}`, ""],
            ["库存不多", `${data.stats.lowStock}`, "5 颗及以下"],
          ].map(([label, value, hint]) => (
            <div key={label} className="rounded-3xl bg-card p-4 ring-1 ring-foreground/10">
              <p className="text-sm text-muted-foreground">{label}</p>
              <p className="mt-1 font-serif text-3xl">{value}</p>
              {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
            </div>
          ))}
        </div>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/artisan/beads/new" className={buttonVariants()}>上传珠子</Link>
          <Link href="/artisan/orders" className={buttonVariants({ variant: "outline" })}>看订单</Link>
        </div>
        <h2 className="mt-10 font-serif text-2xl">最近的订单</h2>
        {data.orders.length === 0 ? <p className="py-8 text-sm text-muted-foreground">还没有人下单。</p> : (
          <ul className="mt-4 space-y-2">
            {data.orders.slice(0, 5).map((order) => (
              <li key={order.id}>
                <Link href={`/artisan/orders/${order.id}`} className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-card px-4 py-3 ring-1 ring-foreground/10">
                  <span>{order.design.title}</span>
                  <span className="text-sm text-muted-foreground">{statusLabel(order.status)} · {formatCny(order.totalCents)} · {formatDate(order.createdAt)}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </ArtisanFrame>
  );
}

function ArtisanBeads({ user }: { user: CurrentUser }) {
  const [beads, setBeads] = useState<CatalogBead[] | null>(null);
  useEffect(() => { if (user.shop) listBeads({ shopId: user.shop.id }).then(setBeads); }, [user]);
  if (!user.shop || !beads) return <Loading />;
  return (
    <ArtisanFrame user={user}>
      <div className="mx-auto max-w-6xl px-4 py-8">
        <div className="flex items-end justify-between">
          <div>
            <h1 className="font-serif text-4xl">珠子</h1>
            <p className="mt-2 text-sm text-muted-foreground">照片保存在这台浏览器里。已经保存的设计仍保留当时的样子。</p>
          </div>
          <Button nativeButton={false} render={<Link href="/artisan/beads/new" />}>上传</Button>
        </div>
        {beads.length === 0 ? <p className="py-16 text-center text-sm text-muted-foreground">工坊还没有珠子。上传第一颗吧。</p> : (
          <ul className="mt-6 divide-y rounded-3xl bg-card px-4 ring-1 ring-foreground/10">
            {beads.map((bead) => (
              <li key={bead.id} className="flex flex-wrap items-center gap-3 py-4">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={bead.imageUrl} alt="" className="size-14 rounded-full" />
                <div className="min-w-0 flex-1">
                  <p className="font-medium">{bead.name}</p>
                  <p className="text-xs text-muted-foreground">{bead.material} · {bead.color} · {bead.diameterMm}mm · {formatCny(bead.priceCents)} · 库存 {bead.stock}</p>
                </div>
                <Button variant="outline" nativeButton={false} render={<Link href={`/artisan/beads/${bead.id}/edit`} />}>编辑</Button>
                <DeleteBeadButton id={bead.id} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </ArtisanFrame>
  );
}

function ArtisanUpload({ user }: { user: CurrentUser }) {
  return (
    <ArtisanFrame user={user}>
      <div className="mx-auto max-w-5xl px-4 py-8">
        <h1 className="font-serif text-4xl">上传一颗珠子</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">照片、材质、直径和单价。它们会留在这台浏览器的市集里。</p>
        <div className="mt-6">
          <BeadForm
            submitLabel="上架这颗珠子"
            onSubmit={async (formData) => {
              const result = await createBead(formData);
              if (result.error) return { error: result.error };
              navigate("/artisan/beads");
            }}
          />
        </div>
      </div>
    </ArtisanFrame>
  );
}

function ArtisanEdit({ id, user }: { id: string; user: CurrentUser }) {
  const [bead, setBead] = useState<CatalogBead | null | undefined>(undefined);
  useEffect(() => { getBead(id).then(setBead); }, [id]);
  if (!user.shop || bead === undefined) return <Loading />;
  if (!bead || bead.shopId !== user.shop.id) return <Missing />;
  return (
    <ArtisanFrame user={user}>
      <div className="mx-auto max-w-5xl px-4 py-8">
        <h1 className="font-serif text-4xl">编辑 {bead.name}</h1>
        <p className="mt-2 text-sm text-muted-foreground">不换照片的话，留空即可。</p>
        <div className="mt-6">
          <BeadForm
            submitLabel="保存修改"
            initial={bead}
            onSubmit={async (formData) => {
              const result = await updateBead(bead.id, formData);
              if (result.error) return { error: result.error };
              navigate("/artisan/beads");
            }}
          />
        </div>
      </div>
    </ArtisanFrame>
  );
}

function ArtisanOrders({ user }: { user: CurrentUser }) {
  const [orders, setOrders] = useState<OrderView[] | null>(null);
  useEffect(() => { if (user.shop) listShopOrders(user.shop.id).then(setOrders); }, [user]);
  if (!user.shop || !orders) return <Loading />;
  return (
    <ArtisanFrame user={user}>
      <div className="mx-auto max-w-3xl px-4 py-8">
        <h1 className="font-serif text-4xl">订单</h1>
        <p className="mt-2 text-sm text-muted-foreground">顾客在这台浏览器里提交的设计会落在这里。</p>
        {orders.length === 0 ? <p className="py-16 text-center text-sm text-muted-foreground">还没有订单。</p> : (
          <ul className="mt-6 space-y-3">
            {orders.map((order) => (
              <li key={order.id}>
                <Link href={`/artisan/orders/${order.id}`} className="block rounded-3xl bg-card p-4 ring-1 ring-foreground/10 hover:ring-primary/40">
                  <div className="flex items-center justify-between gap-3">
                    <h2 className="font-serif text-xl">{order.design.title}</h2>
                    <Badge>{statusLabel(order.status)}</Badge>
                  </div>
                  <p className="mt-2 text-sm text-muted-foreground">{order.contactName} · {order.contactPhone} · {strandLabel(order.design.type)} · {formatCny(order.totalCents)}</p>
                  <p className="mt-1 text-xs text-muted-foreground">{orderCode(order.id)} · {formatDate(order.createdAt)}</p>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </ArtisanFrame>
  );
}

function ArtisanOrder({ id, user }: { id: string; user: CurrentUser }) {
  const [order, setOrder] = useState<OrderView | null | undefined>(undefined);
  const [version, setVersion] = useState(0);
  useEffect(() => {
    if (!user.shop) return;
    getShopOrder(id, user.shop.id).then(setOrder);
  }, [id, user, version]);
  if (!user.shop || order === undefined) return <Loading />;
  if (!order) return <Missing />;
  return (
    <ArtisanFrame user={user}>
      <div className="mx-auto max-w-6xl px-4 py-8">
        <Link href="/artisan/orders" className="text-sm text-muted-foreground">返回订单列表</Link>
        <div className="mt-4">
          <OrderPanel order={order}>
            <div className="rounded-3xl bg-card p-5 ring-1 ring-foreground/10">
              <h2 className="mb-3 font-serif text-xl">更新状态</h2>
              <OrderActions orderId={order.id} status={order.status} onUpdated={() => setVersion((value) => value + 1)} />
            </div>
          </OrderPanel>
        </div>
      </div>
    </ArtisanFrame>
  );
}

function ArtisanShop({ user }: { user: CurrentUser }) {
  const [profile, setProfile] = useState<Awaited<ReturnType<typeof getShopProfile>> | undefined>(undefined);
  const [saved, setSaved] = useState(false);
  useEffect(() => { if (user.shop) getShopProfile(user.shop.id).then(setProfile); }, [user]);
  if (!user.shop || profile === undefined) return <Loading />;
  if (!profile) return <Missing />;
  return (
    <ArtisanFrame user={user}>
      <div className="mx-auto max-w-xl px-4 py-8">
        <h1 className="font-serif text-4xl">店铺资料</h1>
        <p className="mt-2 text-sm text-muted-foreground">顾客在这台浏览器的市集里会看到这些。</p>
        <div className="mt-6">
          <ShopForm
            saved={saved}
            initial={{ artisanName: profile.artisanName, name: profile.name, location: profile.location, bio: profile.bio }}
            onSubmit={async (formData) => {
              const result = await updateShop(formData);
              if (result.error) return result;
              setSaved(true);
              if (user.shop) setProfile(await getShopProfile(user.shop.id));
            }}
          />
        </div>
      </div>
    </ArtisanFrame>
  );
}

function guardArtisan(user: CurrentUser | null, next: string, screen: (user: CurrentUser) => React.ReactNode) {
  if (!user) return <NeedLogin next={next} />;
  if (user.role !== "artisan" || !user.shop) {
    return <div className="mx-auto max-w-lg px-4 py-16 text-center text-sm text-muted-foreground">工坊只对在这台浏览器注册的手艺人开放。<Link href="/register?role=artisan" className="text-primary underline">开一间工坊</Link></div>;
  }
  return screen(user);
}

export function RouteScreen({ location, user }: { location: string; user: CurrentUser | null }) {
  const url = new URL(location, "http://local");
  const parts = url.pathname.split("/").filter(Boolean);
  const search = url.searchParams;
  const [head, second, third, fourth] = parts;

  useEffect(() => {
    const titles: Record<string, string> = {
      beads: "珠子市集",
      design: "串珠设计",
      login: "登录",
      register: "注册",
      me: "我的",
      artisan: "我的工坊",
      shops: "工坊",
      s: "分享",
    };
    document.title = head ? `${titles[head] ?? "拾珠"} · 拾珠` : "拾珠";
  }, [head]);

  if (!head) return <HomeScreen />;
  if (head === "beads" && !second) return <BeadsScreen search={search} />;
  if (head === "beads" && second) return <BeadScreen id={second} />;
  if (head === "shops" && second) return <ShopScreen id={second} />;
  if (head === "design") return <DesignScreen id={search.get("id") ?? undefined} bead={search.get("bead") ?? undefined} user={user} />;
  if (head === "s" && second) return <ShareScreen token={second} user={user} />;
  if (head === "login") return (
    <div className="px-4 py-10">
      <h1 className="mb-6 text-center font-serif text-4xl">登录拾珠</h1>
      <LoginForm next={safeNext(search.get("next"), "")} />
    </div>
  );
  if (head === "register") return (
    <div className="px-4 py-10">
      <h1 className="mb-6 text-center font-serif text-4xl">创建账号</h1>
      <RegisterForm next={safeNext(search.get("next"), "/beads")} role={search.get("role") ?? ""} />
    </div>
  );
  if (head === "me" && !second) return <MyDesignsScreen user={user} />;
  if (head === "me" && second === "orders" && !third) return <MyOrdersScreen user={user} />;
  if (head === "me" && second === "orders" && third) return <MyOrderScreen id={third} user={user} />;
  if (head === "artisan" && !second) return guardArtisan(user, "/artisan", (artisan) => <ArtisanHome user={artisan} />);
  if (head === "artisan" && second === "beads" && !third) return guardArtisan(user, "/artisan/beads", (artisan) => <ArtisanBeads user={artisan} />);
  if (head === "artisan" && second === "beads" && third === "new") return guardArtisan(user, "/artisan/beads/new", (artisan) => <ArtisanUpload user={artisan} />);
  if (head === "artisan" && second === "beads" && third && fourth === "edit") return guardArtisan(user, `/artisan/beads/${third}/edit`, (artisan) => <ArtisanEdit id={third} user={artisan} />);
  if (head === "artisan" && second === "orders" && !third) return guardArtisan(user, "/artisan/orders", (artisan) => <ArtisanOrders user={artisan} />);
  if (head === "artisan" && second === "orders" && third) return guardArtisan(user, `/artisan/orders/${third}`, (artisan) => <ArtisanOrder id={third} user={artisan} />);
  if (head === "artisan" && second === "shop") return guardArtisan(user, "/artisan/shop", (artisan) => <ArtisanShop user={artisan} />);
  return <Missing />;
}
