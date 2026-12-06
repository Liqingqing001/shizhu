"use client";

import { Link, usePathname } from "@/lib/nav";

const links = [
  { href: "/artisan", label: "概览" },
  { href: "/artisan/beads", label: "珠子" },
  { href: "/artisan/beads/new", label: "上传" },
  { href: "/artisan/orders", label: "订单" },
  { href: "/artisan/shop", label: "店铺" },
];

function active(pathname: string, href: string) {
  if (href === "/artisan") return pathname === "/artisan";
  if (href === "/artisan/beads") return pathname === "/artisan/beads";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function ArtisanNav({ pending }: { pending: number }) {
  const pathname = usePathname();
  return (
    <div className="border-b bg-card/80">
      <nav className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-4">
        {links.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className={`shrink-0 border-b-2 px-3 py-3 text-sm ${active(pathname, link.href) ? "border-primary text-foreground" : "border-transparent text-muted-foreground"}`}
          >
            {link.label}
            {link.href === "/artisan/orders" && pending > 0 ? (
              <span className="ml-1 rounded-full bg-primary px-1.5 text-xs text-primary-foreground">{pending}</span>
            ) : null}
          </Link>
        ))}
      </nav>
    </div>
  );
}
