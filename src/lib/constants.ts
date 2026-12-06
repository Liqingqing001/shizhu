import type { OrderStatus, StrandType } from "./types";

export const MATERIALS = [
  "玛瑙",
  "玉",
  "水晶",
  "珍珠",
  "木",
  "陶瓷",
  "绿松石",
  "青金石",
  "菩提",
  "琥珀",
  "黑曜石",
  "其他",
] as const;

export const COLORS = ["红", "绿", "蓝", "紫", "黄", "白", "黑", "棕", "透明", "多彩"] as const;

export const SIZE_FILTERS = [
  { id: "", label: "全部尺寸" },
  { id: "s", label: "6mm 及以下" },
  { id: "m", label: "6–8mm" },
  { id: "l", label: "8–10mm" },
  { id: "xl", label: "10mm 以上" },
] as const;

export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  pending: "待确认",
  confirmed: "已确认",
  making: "制作中",
  done: "已完成",
  cancelled: "已取消",
};

export const STATUS_ACTIONS: Record<string, { status: OrderStatus; label: string }[]> = {
  pending: [
    { status: "confirmed", label: "确认接单" },
    { status: "cancelled", label: "婉拒" },
  ],
  confirmed: [
    { status: "making", label: "开始制作" },
    { status: "cancelled", label: "取消订单" },
  ],
  making: [
    { status: "done", label: "标记完成" },
    { status: "cancelled", label: "取消订单" },
  ],
  done: [],
  cancelled: [],
};

export function statusLabel(status: string) {
  return ORDER_STATUS_LABEL[status as OrderStatus] ?? status;
}

export function strandLabel(type: StrandType | string) {
  return type === "necklace" ? "项链" : "手串";
}

export const BRACELET_PRESETS = [14, 15, 16, 17, 18];
export const NECKLACE_PRESETS = [36, 40, 45, 50, 60];
