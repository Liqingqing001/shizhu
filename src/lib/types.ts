export type Role = "artisan" | "customer";
export type StrandType = "bracelet" | "necklace";
export type OrderStatus = "pending" | "confirmed" | "making" | "done" | "cancelled";

export type CurrentUser = {
  id: string;
  email: string;
  name: string;
  role: Role;
  shop: { id: string; name: string } | null;
};

export type CatalogBead = {
  id: string;
  name: string;
  material: string;
  color: string;
  diameterMm: number;
  priceCents: number;
  stock: number;
  imageUrl: string;
  shopId: string;
  shopName: string;
  shopLocation: string;
  artisanName: string;
};

export type StrandBead = {
  key: string;
  beadId: string;
  name: string;
  material: string;
  color: string;
  diameterMm: number;
  priceCents: number;
  imageUrl: string;
  shopId: string;
  shopName: string;
};

export type DesignView = {
  id: string;
  title: string;
  type: StrandType;
  targetMm: number;
  shareToken: string;
  shopId: string;
  shopName: string;
  ownerId: string;
  ownerName: string;
  items: StrandBead[];
  totalCents: number;
  updatedAt: string;
};

export type OrderView = {
  id: string;
  status: string;
  totalCents: number;
  contactName: string;
  contactPhone: string;
  contactWechat: string;
  note: string;
  createdAt: string;
  shopId: string;
  shopName: string;
  customerName: string;
  design: DesignView;
};
