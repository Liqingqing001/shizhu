"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { navigate, Link } from "@/lib/nav";
import { safeNext } from "@/lib/format";
import { login, register } from "@/lib/store";

const demos = [
  { email: "xiaoman@shizhu.test", label: "顾客 · 苏小满", next: "/design" },
  { email: "wanning@shizhu.test", label: "匠人 · 晚宁青瓷", next: "/artisan" },
  { email: "shiguang@shizhu.test", label: "匠人 · 拾光南红", next: "/artisan" },
];

export function LoginForm({ next }: { next: string }) {
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function submit(email: string, password: string, destination: string) {
    setPending(true);
    setError("");
    const result = await login(email, password);
    setPending(false);
    if ("error" in result && result.error) {
      setError(result.error);
      return;
    }
    const user = result.user;
    navigate(safeNext(destination, user?.role === "artisan" ? "/artisan" : "/beads"));
  }

  return (
    <div className="mx-auto grid w-full max-w-md gap-6">
      <form
        className="grid gap-4 rounded-3xl bg-card p-5 ring-1 ring-foreground/10"
        onSubmit={(event) => {
          event.preventDefault();
          const data = new FormData(event.currentTarget);
          submit(String(data.get("email") ?? ""), String(data.get("password") ?? ""), next);
        }}
      >
        {error ? <p className="rounded-xl bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p> : null}
        <label className="grid gap-1 text-sm">
          邮箱
          <Input name="email" type="email" required autoComplete="email" placeholder="you@example.com" />
        </label>
        <label className="grid gap-1 text-sm">
          密码
          <Input name="password" type="password" required autoComplete="current-password" />
        </label>
        <Button type="submit" disabled={pending}>{pending ? "登录中…" : "登录"}</Button>
        <p className="text-sm text-muted-foreground">
          还没有账号？ <Link href={`/register?next=${encodeURIComponent(next)}`} className="text-primary underline">注册</Link>
        </p>
      </form>
      <div className="rounded-3xl bg-card p-5 ring-1 ring-foreground/10">
        <p className="font-serif text-lg">演示账号</p>
        <p className="mt-1 text-sm text-muted-foreground">只在这台浏览器里有效。密码都是 shizhu123。</p>
        <div className="mt-3 grid gap-2">
          {demos.map((demo) => (
            <Button key={demo.email} type="button" variant="outline" className="w-full" disabled={pending} onClick={() => submit(demo.email, "shizhu123", next || demo.next)}>
              {demo.label}
            </Button>
          ))}
        </div>
      </div>
    </div>
  );
}

export function RegisterForm({ next, role }: { next: string; role: string }) {
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  return (
    <form
      className="mx-auto grid w-full max-w-md gap-4 rounded-3xl bg-card p-5 ring-1 ring-foreground/10"
      onSubmit={async (event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        const chosen = String(data.get("role") ?? "customer");
        setPending(true);
        setError("");
        const result = await register({
          name: String(data.get("name") ?? ""),
          email: String(data.get("email") ?? ""),
          password: String(data.get("password") ?? ""),
          role: chosen === "artisan" ? "artisan" : "customer",
          shopName: String(data.get("shopName") ?? ""),
          location: String(data.get("location") ?? ""),
        });
        setPending(false);
        if ("error" in result && result.error) {
          setError(result.error);
          return;
        }
        navigate(chosen === "artisan" ? "/artisan" : safeNext(next, "/beads"));
      }}
    >
      {error ? <p className="rounded-xl bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p> : null}
      <fieldset className="grid grid-cols-2 gap-2">
        <legend className="mb-2 text-sm">我是</legend>
        <RoleChoice value="customer" label="来串珠" defaultChecked={role !== "artisan"} />
        <RoleChoice value="artisan" label="手艺人" defaultChecked={role === "artisan"} />
      </fieldset>
      <label className="grid gap-1 text-sm">
        名字
        <Input name="name" required placeholder="怎么称呼你" />
      </label>
      <label className="grid gap-1 text-sm">
        邮箱
        <Input name="email" type="email" required autoComplete="email" />
      </label>
      <label className="grid gap-1 text-sm">
        密码
        <Input name="password" type="password" required minLength={6} autoComplete="new-password" />
      </label>
      <label className="grid gap-1 text-sm">
        店名
        <Input name="shopName" placeholder="手艺人必填" />
      </label>
      <label className="grid gap-1 text-sm">
        所在城市
        <Input name="location" placeholder="选填" />
      </label>
      <Button type="submit" disabled={pending}>{pending ? "注册中…" : "创建账号"}</Button>
      <p className="text-sm text-muted-foreground">
        已经有账号？ <Link href={`/login?next=${encodeURIComponent(next)}`} className="text-primary underline">登录</Link>
      </p>
    </form>
  );
}

function RoleChoice({ value, label, defaultChecked }: { value: string; label: string; defaultChecked: boolean }) {
  return (
    <label className="flex cursor-pointer items-center justify-center rounded-full bg-muted px-3 py-2 text-sm has-checked:bg-primary has-checked:text-primary-foreground">
      <input type="radio" name="role" value={value} defaultChecked={defaultChecked} className="sr-only" />
      {label}
    </label>
  );
}
