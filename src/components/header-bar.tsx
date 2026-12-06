"use client";

import { useState } from "react";
import { Menu, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Link, usePathname } from "@/lib/nav";
import type { CurrentUser } from "@/lib/types";

function linksFor(user: CurrentUser | null) {
  const links = [
    { href: "/beads", label: "珠子市集" },
    { href: "/design", label: "串珠设计" },
  ];
  if (user?.role === "customer") {
    links.push({ href: "/me", label: "我的设计" }, { href: "/me/orders", label: "我的订单" });
  }
  if (user?.role === "artisan") {
    links.push({ href: "/artisan", label: "我的工坊" }, { href: "/artisan/beads/new", label: "上传珠子" });
  }
  return links;
}

export function HeaderBar({ user, onLogout }: { user: CurrentUser | null; onLogout: () => void }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const links = linksFor(user);

  return (
    <header className="sticky top-0 z-40 border-b border-border/80 bg-background/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4">
        <Link href="/" className="flex items-center gap-2" onClick={() => setOpen(false)}>
          <span className="flex size-8 items-center justify-center rounded-full bg-primary text-sm text-primary-foreground">珠</span>
          <span className="font-serif text-xl tracking-wide">拾珠</span>
        </Link>
        <nav className="hidden items-center gap-1 md:flex">
          {links.map((link) => {
            const active = pathname === link.href || pathname.startsWith(`${link.href}/`);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`rounded-full px-3 py-1.5 text-sm ${active ? "bg-accent text-foreground" : "text-muted-foreground hover:text-foreground"}`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>
        <div className="hidden items-center gap-2 md:flex">
          {user ? (
            <>
              <span className="max-w-32 truncate text-sm text-muted-foreground">{user.name}</span>
              <Button type="button" variant="outline" size="sm" onClick={onLogout}>
                退出
              </Button>
            </>
          ) : (
            <>
              <Button variant="ghost" nativeButton={false} render={<Link href="/login" />}>
                登录
              </Button>
              <Button nativeButton={false} render={<Link href="/register" />}>注册</Button>
            </>
          )}
        </div>
        <button
          type="button"
          className="inline-flex size-10 items-center justify-center rounded-full border md:hidden"
          aria-label={open ? "关闭菜单" : "打开菜单"}
          onClick={() => setOpen((value) => !value)}
        >
          {open ? <X className="size-4" /> : <Menu className="size-4" />}
        </button>
      </div>
      {open ? (
        <div className="space-y-1 border-t px-4 py-3 md:hidden">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={() => setOpen(false)}
              className="block rounded-xl px-3 py-2 text-sm hover:bg-accent"
            >
              {link.label}
            </Link>
          ))}
          {user ? (
            <button type="button" onClick={onLogout} className="block w-full rounded-xl px-3 py-2 text-left text-sm hover:bg-accent">
              退出（{user.name}）
            </button>
          ) : (
            <div className="flex gap-2 pt-1">
              <Button variant="outline" className="flex-1" nativeButton={false} render={<Link href="/login" />}>
                登录
              </Button>
              <Button className="flex-1" nativeButton={false} render={<Link href="/register" />}>
                注册
              </Button>
            </div>
          )}
        </div>
      ) : null}
    </header>
  );
}
