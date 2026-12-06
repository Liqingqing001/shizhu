"use client";

import { useEffect, useState } from "react";
import { currentPath, withBase } from "@/lib/base";

export function navigate(href: string, mode: "push" | "replace" = "push") {
  const url = withBase(href);
  if (mode === "replace") history.replaceState(null, "", url);
  else history.pushState(null, "", url);
  window.dispatchEvent(new Event("shizhu-nav"));
}

export function useRouter() {
  return {
    push: (href: string) => navigate(href),
    replace: (href: string) => navigate(href, "replace"),
  };
}

export function usePathname() {
  const [path, setPath] = useState("/");
  useEffect(() => {
    const read = () => setPath(currentPath().split("?")[0] || "/");
    read();
    window.addEventListener("popstate", read);
    window.addEventListener("shizhu-nav", read);
    return () => {
      window.removeEventListener("popstate", read);
      window.removeEventListener("shizhu-nav", read);
    };
  }, []);
  return path;
}

export function Link({
  href,
  className,
  children,
  onClick,
}: {
  href: string;
  className?: string;
  children?: React.ReactNode;
  onClick?: (event: React.MouseEvent<HTMLAnchorElement>) => void;
}) {
  return (
    <a
      href={withBase(href)}
      className={className}
      onClick={(event) => {
        onClick?.(event);
        if (
          event.defaultPrevented ||
          event.metaKey ||
          event.ctrlKey ||
          event.shiftKey ||
          event.altKey ||
          event.button !== 0
        ) {
          return;
        }
        event.preventDefault();
        navigate(href);
      }}
    >
      {children}
    </a>
  );
}
