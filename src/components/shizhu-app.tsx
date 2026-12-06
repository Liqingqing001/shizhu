"use client";

import { useEffect, useState } from "react";
import { HeaderBar } from "@/components/header-bar";
import { SiteFooter } from "@/components/site-footer";
import { Button } from "@/components/ui/button";
import { currentPath } from "@/lib/base";
import { currentUser, ensureSeed, logout, resetLocalData } from "@/lib/store";
import type { CurrentUser } from "@/lib/types";
import { RouteScreen } from "@/views/screens";

export function ShizhuApp() {
  const [booted, setBooted] = useState(false);
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [location, setLocation] = useState("/");

  useEffect(() => {
    let cancel = false;
    ensureSeed()
      .then(() => currentUser())
      .then((next) => {
        if (cancel) return;
        setUser(next);
        setLocation(currentPath());
        setBooted(true);
      });
    const refreshUser = () => {
      currentUser().then(setUser);
    };
    const refreshLocation = () => setLocation(currentPath());
    window.addEventListener("shizhu-auth", refreshUser);
    window.addEventListener("shizhu-nav", refreshLocation);
    window.addEventListener("popstate", refreshLocation);
    return () => {
      cancel = true;
      window.removeEventListener("shizhu-auth", refreshUser);
      window.removeEventListener("shizhu-nav", refreshLocation);
      window.removeEventListener("popstate", refreshLocation);
    };
  }, []);

  if (!booted) {
    return <div className="px-4 py-16 text-sm text-muted-foreground">正在拾起珠子…</div>;
  }

  return (
    <>
      <div className="border-b border-primary/20 bg-accent px-4 py-2 text-sm text-accent-foreground">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2">
          <p>本地演示：珠子、设计和订单只保存在这台浏览器，不会同步到其他人或设备。演示密码 shizhu123。</p>
          <Button type="button" variant="outline" size="sm" onClick={() => resetLocalData()}>
            清空本机数据
          </Button>
        </div>
      </div>
      <HeaderBar
        user={user}
        onLogout={() => {
          logout();
          setUser(null);
        }}
      />
      <main className="flex-1">
        <RouteScreen location={location} user={user} />
      </main>
      <SiteFooter />
    </>
  );
}
