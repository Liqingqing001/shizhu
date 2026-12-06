export function basePath() {
  const value = process.env.NEXT_PUBLIC_BASE_PATH || "";
  if (!value || value === "/") return "";
  return value.endsWith("/") ? value.slice(0, -1) : value;
}

export function withBase(path: string) {
  const base = basePath();
  const normalized = path.startsWith("/") ? path : `/${path}`;
  return `${base}${normalized}`;
}

export function absoluteUrl(path: string) {
  return `${window.location.origin}${withBase(path)}`;
}

export function currentPath() {
  const base = basePath();
  let path = window.location.pathname;
  if (base && (path === base || path.startsWith(`${base}/`))) {
    path = path.slice(base.length) || "/";
  }
  if (path.length > 1 && path.endsWith("/")) path = path.slice(0, -1);
  return `${path}${window.location.search}`;
}
