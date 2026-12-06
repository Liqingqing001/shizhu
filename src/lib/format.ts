import { withBase } from "@/lib/base";

export function mediaUrl(imagePath: string) {
  if (imagePath.startsWith("blob:") || imagePath.startsWith("data:")) return imagePath;
  const parts = imagePath.split("/").filter(Boolean).map(encodeURIComponent);
  return withBase(`/${parts.join("/")}`);
}

export function formatCny(cents: number) {
  return `¥${(cents / 100).toFixed(2)}`;
}

export function formatDate(value: string | Date) {
  return new Intl.DateTimeFormat("zh-CN", {
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

export function strandLength(items: { diameterMm: number }[]) {
  return items.reduce((sum, item) => sum + item.diameterMm, 0);
}

export function safeNext(input: unknown, fallback = "/") {
  if (typeof input !== "string") return fallback;
  if (!input.startsWith("/") || input.startsWith("//") || input.includes("\\")) return fallback;
  return input;
}

export function orderCode(id: string) {
  return id.slice(-6).toUpperCase();
}
