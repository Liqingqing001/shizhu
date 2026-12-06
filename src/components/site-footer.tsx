import { Link } from "@/lib/nav";

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-border/80">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-8 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
        <p>拾珠 · 浏览器里的串珠演示。数据不离开这台设备，也没有支付和物流。</p>
        <div className="flex gap-4">
          <Link href="/beads" className="hover:text-foreground">市集</Link>
          <Link href="/design" className="hover:text-foreground">设计</Link>
          <Link href="/register?role=artisan" className="hover:text-foreground">开一间工坊</Link>
        </div>
      </div>
    </footer>
  );
}
