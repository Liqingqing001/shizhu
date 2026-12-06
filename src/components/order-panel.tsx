import { StrandPreview } from "@/components/strand-preview";
import { Badge } from "@/components/ui/badge";
import { statusLabel, strandLabel } from "@/lib/constants";
import { formatCny, formatDate, orderCode, strandLength } from "@/lib/format";
import type { OrderView } from "@/lib/types";

export function OrderPanel({ order, children }: { order: OrderView; children?: React.ReactNode }) {
  const groups = new Map<string, { name: string; count: number; priceCents: number; diameterMm: number; imageUrl: string }>();
  for (const item of order.design.items) {
    const current = groups.get(item.beadId);
    if (current) current.count += 1;
    else {
      groups.set(item.beadId, {
        name: item.name,
        count: 1,
        priceCents: item.priceCents,
        diameterMm: item.diameterMm,
        imageUrl: item.imageUrl,
      });
    }
  }
  const used = strandLength(order.design.items);

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,420px)_minmax(0,1fr)]">
      <div className="overflow-hidden rounded-[2rem] bg-[radial-gradient(circle_at_50%_42%,#fffaf3,#f0ddc4)] p-4 ring-1 ring-foreground/10">
        <StrandPreview
          beads={order.design.items}
          type={order.design.type}
          targetMm={order.design.targetMm}
          center={
            order.design.type === "bracelet" ? (
              <div className="text-center">
                <div className="font-serif text-xl">{order.design.title}</div>
                <div className="text-sm text-muted-foreground">{order.design.items.length} 颗</div>
                <div className="mt-1 font-medium text-primary">{formatCny(order.totalCents)}</div>
              </div>
            ) : undefined
          }
        />
      </div>
      <div className="space-y-4">
        <div className="rounded-3xl bg-card p-5 ring-1 ring-foreground/10">
          <div className="flex flex-wrap items-center gap-2">
            <Badge>{statusLabel(order.status)}</Badge>
            <span className="text-sm text-muted-foreground">订单 {orderCode(order.id)}</span>
          </div>
          <h1 className="mt-3 font-serif text-3xl">{order.design.title}</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {strandLabel(order.design.type)} · {order.shopName} · {formatDate(order.createdAt)}
          </p>
          <p className="mt-4 font-serif text-2xl text-primary">{formatCny(order.totalCents)}</p>
          <p className="mt-1 text-sm text-muted-foreground">
            {order.design.items.length} 颗，串长 {used.toFixed(0)} mm，目标 {order.design.targetMm.toFixed(0)} mm
          </p>
        </div>
        <div className="rounded-3xl bg-card p-5 ring-1 ring-foreground/10">
          <h2 className="font-serif text-xl">珠子</h2>
          <ul className="mt-3 divide-y">
            {[...groups.values()].map((item) => (
              <li key={item.name} className="flex items-center gap-3 py-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={item.imageUrl} alt="" className="size-12 rounded-full" />
                <div className="min-w-0 flex-1">
                  <p className="truncate">{item.name}</p>
                  <p className="text-xs text-muted-foreground">{item.diameterMm}mm · {formatCny(item.priceCents)}/颗</p>
                </div>
                <p className="text-sm">× {item.count}</p>
                <p className="w-20 text-right text-sm">{formatCny(item.priceCents * item.count)}</p>
              </li>
            ))}
          </ul>
        </div>
        <div className="rounded-3xl bg-card p-5 ring-1 ring-foreground/10">
          <h2 className="font-serif text-xl">联系</h2>
          <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
            <div><dt className="text-muted-foreground">称呼</dt><dd>{order.contactName}</dd></div>
            <div><dt className="text-muted-foreground">手机</dt><dd>{order.contactPhone}</dd></div>
            <div><dt className="text-muted-foreground">微信</dt><dd>{order.contactWechat || "未留"}</dd></div>
            <div><dt className="text-muted-foreground">顾客账号</dt><dd>{order.customerName}</dd></div>
          </dl>
          {order.note ? <p className="mt-3 rounded-2xl bg-muted px-3 py-2 text-sm">{order.note}</p> : null}
        </div>
        {children}
      </div>
    </div>
  );
}
