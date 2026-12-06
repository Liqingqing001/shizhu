import { demoBeads, demoCustomer, demoPassword, demoShops } from "@/data/catalog";
import { STATUS_ACTIONS } from "@/lib/constants";
import { mediaUrl } from "@/lib/format";
import type { CatalogBead, CurrentUser, DesignView, OrderView, StrandType } from "@/lib/types";

const DB_NAME = "shizhu";
const DB_VERSION = 1;
const SESSION_KEY = "shizhu_session";

type UserRow = {
  id: string;
  email: string;
  password: string;
  name: string;
  role: "artisan" | "customer";
};

type ShopRow = {
  id: string;
  userId: string;
  name: string;
  bio: string;
  location: string;
};

type BeadRow = {
  id: string;
  shopId: string;
  name: string;
  material: string;
  color: string;
  diameterMm: number;
  priceCents: number;
  stock: number;
  imagePath: string;
  createdAt: string;
};

type DesignItemRow = {
  position: number;
  beadId: string;
  shopId: string;
  name: string;
  material: string;
  color: string;
  diameterMm: number;
  priceCents: number;
  imagePath: string;
};

type DesignRow = {
  id: string;
  userId: string;
  shopId: string;
  title: string;
  type: StrandType;
  targetMm: number;
  shareToken: string;
  items: DesignItemRow[];
  createdAt: string;
  updatedAt: string;
};

type OrderRow = {
  id: string;
  designId: string;
  customerId: string;
  shopId: string;
  contactName: string;
  contactPhone: string;
  contactWechat: string;
  note: string;
  status: string;
  totalCents: number;
  createdAt: string;
};

type ImageRow = { id: string; blob: Blob };

export type ShopCard = {
  id: string;
  name: string;
  location: string;
  bio: string;
  artisanName: string;
  beadCount: number;
};

const blobUrls = new Map<string, string>();
let database: Promise<IDBDatabase> | null = null;

function request<T>(req: IDBRequest<T>) {
  return new Promise<T>((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function openDatabase() {
  if (!database) {
    database = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains("users")) db.createObjectStore("users", { keyPath: "id" });
        if (!db.objectStoreNames.contains("shops")) db.createObjectStore("shops", { keyPath: "id" });
        if (!db.objectStoreNames.contains("beads")) db.createObjectStore("beads", { keyPath: "id" });
        if (!db.objectStoreNames.contains("designs")) db.createObjectStore("designs", { keyPath: "id" });
        if (!db.objectStoreNames.contains("orders")) db.createObjectStore("orders", { keyPath: "id" });
        if (!db.objectStoreNames.contains("images")) db.createObjectStore("images", { keyPath: "id" });
        if (!db.objectStoreNames.contains("meta")) db.createObjectStore("meta", { keyPath: "key" });
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }
  return database;
}

async function get<T>(store: string, id: string): Promise<T | undefined> {
  const db = await openDatabase();
  return request(db.transaction(store, "readonly").objectStore(store).get(id));
}

async function put(store: string, value: unknown) {
  const db = await openDatabase();
  const tx = db.transaction(store, "readwrite");
  tx.objectStore(store).put(value);
  await transactionDone(tx);
}

async function remove(store: string, id: string) {
  const db = await openDatabase();
  const tx = db.transaction(store, "readwrite");
  tx.objectStore(store).delete(id);
  await transactionDone(tx);
}

async function all<T>(store: string): Promise<T[]> {
  const db = await openDatabase();
  return request(db.transaction(store, "readonly").objectStore(store).getAll());
}

function transactionDone(tx: IDBTransaction) {
  return new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error ?? new Error("事务中断"));
  });
}

async function resolveImage(imagePath: string) {
  if (!imagePath.startsWith("idb:")) return mediaUrl(imagePath);
  const id = imagePath.slice(4);
  const cached = blobUrls.get(id);
  if (cached) return cached;
  const row = await get<ImageRow>("images", id);
  if (!row) return "";
  const url = URL.createObjectURL(row.blob);
  blobUrls.set(id, url);
  return url;
}

function sessionUserId() {
  return localStorage.getItem(SESSION_KEY);
}

export function notifyAuth() {
  window.dispatchEvent(new Event("shizhu-auth"));
}

export async function ensureSeed() {
  const seeded = await get<{ key: string }>("meta", "seeded");
  if (seeded) return;
  const now = new Date().toISOString();
  const users: UserRow[] = [
    { id: "user-xiaoman", email: demoCustomer.email, password: demoPassword, name: demoCustomer.name, role: "customer" },
    { id: "user-wanning", email: demoShops.wanning.email, password: demoPassword, name: demoShops.wanning.name, role: "artisan" },
    { id: "user-shiguang", email: demoShops.shiguang.email, password: demoPassword, name: demoShops.shiguang.name, role: "artisan" },
  ];
  const shops: ShopRow[] = [
    { id: "shop-wanning", userId: "user-wanning", name: demoShops.wanning.shopName, bio: demoShops.wanning.bio, location: demoShops.wanning.location },
    { id: "shop-shiguang", userId: "user-shiguang", name: demoShops.shiguang.shopName, bio: demoShops.shiguang.bio, location: demoShops.shiguang.location },
  ];
  const beads: BeadRow[] = demoBeads.map((bead, index) => ({
    id: `bead-${bead.slug}`,
    shopId: bead.shop === "wanning" ? "shop-wanning" : "shop-shiguang",
    name: bead.name,
    material: bead.material,
    color: bead.color,
    diameterMm: bead.diameterMm,
    priceCents: bead.priceCents,
    stock: bead.stock,
    imagePath: `beads/${bead.slug}.svg`,
    createdAt: new Date(Date.parse(now) + index * 1000).toISOString(),
  }));
  const bySlug = new Map(beads.map((bead) => [bead.id.replace("bead-", ""), bead]));
  const braceletItems = Array.from({ length: 5 }, () => ["douqing", "crystal", "douqing", "pearl"]).flat().map((slug, position) => itemFrom(bySlug.get(slug)!, position));
  const necklaceItems = Array.from({ length: 10 }, () => ["nanhong", "lapis", "amber", "nanhong"]).flat().map((slug, position) => itemFrom(bySlug.get(slug)!, position));
  for (const item of braceletItems) {
    const bead = beads.find((row) => row.id === item.beadId);
    if (bead) bead.stock -= 1;
  }
  const designs: DesignRow[] = [
    {
      id: "design-demo-wanning",
      userId: "user-xiaoman",
      shopId: "shop-wanning",
      title: "豆青日常",
      type: "bracelet",
      targetMm: 160,
      shareToken: "demo-wanning",
      items: braceletItems,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "design-demo-nanhong",
      userId: "user-xiaoman",
      shopId: "shop-shiguang",
      title: "柿子红长链",
      type: "necklace",
      targetMm: 450,
      shareToken: "demo-nanhong",
      items: necklaceItems,
      createdAt: now,
      updatedAt: now,
    },
  ];
  const orders: OrderRow[] = [
    {
      id: "order-demo-wanning",
      designId: "design-demo-wanning",
      customerId: "user-xiaoman",
      shopId: "shop-wanning",
      contactName: demoCustomer.name,
      contactPhone: "13800001111",
      contactWechat: "xiaoman",
      note: "希望这周末前能取，手围大概 15 厘米，串松一点点就好。",
      status: "pending",
      totalCents: braceletItems.reduce((sum, item) => sum + item.priceCents, 0),
      createdAt: now,
    },
  ];
  const db = await openDatabase();
  const tx = db.transaction(["users", "shops", "beads", "designs", "orders", "meta"], "readwrite");
  for (const user of users) tx.objectStore("users").put(user);
  for (const shop of shops) tx.objectStore("shops").put(shop);
  for (const bead of beads) tx.objectStore("beads").put(bead);
  for (const design of designs) tx.objectStore("designs").put(design);
  for (const order of orders) tx.objectStore("orders").put(order);
  tx.objectStore("meta").put({ key: "seeded", value: "1" });
  await transactionDone(tx);
}

function itemFrom(bead: BeadRow, position: number): DesignItemRow {
  return {
    position,
    beadId: bead.id,
    shopId: bead.shopId,
    name: bead.name,
    material: bead.material,
    color: bead.color,
    diameterMm: bead.diameterMm,
    priceCents: bead.priceCents,
    imagePath: bead.imagePath,
  };
}

async function toCatalog(bead: BeadRow): Promise<CatalogBead> {
  const shop = await get<ShopRow>("shops", bead.shopId);
  const user = shop ? await get<UserRow>("users", shop.userId) : undefined;
  return {
    id: bead.id,
    name: bead.name,
    material: bead.material,
    color: bead.color,
    diameterMm: bead.diameterMm,
    priceCents: bead.priceCents,
    stock: bead.stock,
    imageUrl: await resolveImage(bead.imagePath),
    shopId: bead.shopId,
    shopName: shop?.name ?? "工坊",
    shopLocation: shop?.location ?? "",
    artisanName: user?.name ?? "",
  };
}

async function toDesign(design: DesignRow): Promise<DesignView> {
  const shop = await get<ShopRow>("shops", design.shopId);
  const owner = await get<UserRow>("users", design.userId);
  const items = await Promise.all(
    [...design.items].sort((a, b) => a.position - b.position).map(async (item) => ({
      key: `${item.beadId}-${item.position}`,
      beadId: item.beadId,
      name: item.name,
      material: item.material,
      color: item.color,
      diameterMm: item.diameterMm,
      priceCents: item.priceCents,
      imageUrl: await resolveImage(item.imagePath),
      shopId: item.shopId,
      shopName: shop?.name ?? "工坊",
    })),
  );
  return {
    id: design.id,
    title: design.title,
    type: design.type,
    targetMm: design.targetMm,
    shareToken: design.shareToken,
    shopId: design.shopId,
    shopName: shop?.name ?? "工坊",
    ownerId: design.userId,
    ownerName: owner?.name ?? "",
    items,
    totalCents: items.reduce((sum, item) => sum + item.priceCents, 0),
    updatedAt: design.updatedAt,
  };
}

async function toOrder(order: OrderRow): Promise<OrderView | null> {
  const design = await get<DesignRow>("designs", order.designId);
  const shop = await get<ShopRow>("shops", order.shopId);
  const customer = await get<UserRow>("users", order.customerId);
  if (!design || !shop || !customer) return null;
  return {
    id: order.id,
    status: order.status,
    totalCents: order.totalCents,
    contactName: order.contactName,
    contactPhone: order.contactPhone,
    contactWechat: order.contactWechat,
    note: order.note,
    createdAt: order.createdAt,
    shopId: shop.id,
    shopName: shop.name,
    customerName: customer.name,
    design: await toDesign(design),
  };
}

export async function currentUser(): Promise<CurrentUser | null> {
  const id = sessionUserId();
  if (!id) return null;
  const user = await get<UserRow>("users", id);
  if (!user) return null;
  const shops = await all<ShopRow>("shops");
  const shop = shops.find((item) => item.userId === user.id) ?? null;
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    shop: shop ? { id: shop.id, name: shop.name } : null,
  };
}

export async function login(email: string, password: string) {
  const users = await all<UserRow>("users");
  const user = users.find((item) => item.email === email.trim().toLowerCase());
  if (!user || user.password !== password) return { error: "邮箱或密码不对" as const };
  localStorage.setItem(SESSION_KEY, user.id);
  notifyAuth();
  return { user: await currentUser() };
}

export async function register(input: {
  name: string;
  email: string;
  password: string;
  role: "artisan" | "customer";
  shopName: string;
  location: string;
}) {
  const name = input.name.trim();
  const email = input.email.trim().toLowerCase();
  const shopName = input.shopName.trim();
  if (!name || name.length > 20) return { error: "请填写 20 字以内的名字" };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: "请填写有效邮箱" };
  if (input.password.length < 6) return { error: "密码至少 6 位" };
  if (input.role === "artisan" && !shopName) return { error: "手艺人需要一个店名" };
  const users = await all<UserRow>("users");
  if (users.some((user) => user.email === email)) return { error: "这个邮箱已经注册过了" };
  const id = crypto.randomUUID();
  await put("users", { id, email, password: input.password, name, role: input.role } satisfies UserRow);
  if (input.role === "artisan") {
    await put("shops", {
      id: crypto.randomUUID(),
      userId: id,
      name: shopName.slice(0, 30),
      location: input.location.trim().slice(0, 20),
      bio: "",
    } satisfies ShopRow);
  }
  localStorage.setItem(SESSION_KEY, id);
  notifyAuth();
  return { user: await currentUser() };
}

export function logout() {
  localStorage.removeItem(SESSION_KEY);
  notifyAuth();
}

export async function resetLocalData() {
  const db = await openDatabase();
  db.close();
  database = null;
  blobUrls.clear();
  localStorage.removeItem(SESSION_KEY);
  await new Promise<void>((resolve, reject) => {
    const req = indexedDB.deleteDatabase(DB_NAME);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
    req.onblocked = () => resolve();
  });
  window.location.reload();
}

export async function listShops(): Promise<ShopCard[]> {
  const [shops, users, beads] = await Promise.all([all<ShopRow>("shops"), all<UserRow>("users"), all<BeadRow>("beads")]);
  return shops.map((shop) => ({
    id: shop.id,
    name: shop.name,
    location: shop.location,
    bio: shop.bio,
    artisanName: users.find((user) => user.id === shop.userId)?.name ?? "",
    beadCount: beads.filter((bead) => bead.shopId === shop.id).length,
  }));
}

export async function getShop(id: string) {
  const shop = await get<ShopRow>("shops", id);
  if (!shop) return null;
  const user = await get<UserRow>("users", shop.userId);
  return { ...shop, artisanName: user?.name ?? "" };
}

export async function listBeads(filters: { shopId?: string; material?: string; color?: string; size?: string; q?: string }) {
  const beads = await all<BeadRow>("beads");
  const filtered = beads.filter((bead) => {
    if (filters.shopId && bead.shopId !== filters.shopId) return false;
    if (filters.material && bead.material !== filters.material) return false;
    if (filters.color && bead.color !== filters.color) return false;
    if (filters.q && !bead.name.includes(filters.q)) return false;
    if (filters.size === "s" && bead.diameterMm > 6) return false;
    if (filters.size === "m" && !(bead.diameterMm > 6 && bead.diameterMm <= 8)) return false;
    if (filters.size === "l" && !(bead.diameterMm > 8 && bead.diameterMm <= 10)) return false;
    if (filters.size === "xl" && bead.diameterMm <= 10) return false;
    return true;
  });
  filtered.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return Promise.all(filtered.map(toCatalog));
}

export async function getBead(id: string) {
  const bead = await get<BeadRow>("beads", id);
  return bead ? toCatalog(bead) : null;
}

export async function listCatalog() {
  return listBeads({});
}

async function saveImage(file: File) {
  if (file.size > 3 * 1024 * 1024) return { error: "图片请小于 3MB" as const };
  if (!["image/jpeg", "image/png", "image/webp", "image/gif"].includes(file.type)) {
    return { error: "请上传 JPG、PNG、WebP 或 GIF" as const };
  }
  const id = crypto.randomUUID();
  await put("images", { id, blob: file } satisfies ImageRow);
  return { path: `idb:${id}` };
}

function readBeadFields(formData: FormData) {
  const name = String(formData.get("name") ?? "").trim();
  const material = String(formData.get("material") ?? "").trim();
  const color = String(formData.get("color") ?? "").trim();
  const diameterMm = Number(formData.get("diameterMm"));
  const priceYuan = Number(formData.get("priceYuan"));
  const stock = Number(formData.get("stock"));
  if (!name || name.length > 30) return { error: "请填写 30 字以内的珠子名字" };
  if (!material || material.length > 20) return { error: "请填写材质" };
  if (!color || color.length > 10) return { error: "请填写颜色" };
  if (!Number.isFinite(diameterMm) || diameterMm <= 0 || diameterMm > 30) return { error: "直径请填 0 到 30 之间的毫米数" };
  if (!Number.isFinite(priceYuan) || priceYuan < 0 || priceYuan >= 100000) return { error: "请填写每颗珠子的价格" };
  if (!Number.isInteger(stock) || stock < 0 || stock > 100000) return { error: "库存请填 0 以上的整数" };
  return { data: { name, material, color, diameterMm, priceCents: Math.round(priceYuan * 100), stock } };
}

export async function createBead(formData: FormData): Promise<{ error?: string }> {
  const user = await currentUser();
  if (!user?.shop) return { error: "只有手艺人可以上传珠子" };
  const parsed = readBeadFields(formData);
  if ("error" in parsed) return { error: parsed.error };
  const file = formData.get("image");
  if (!(file instanceof File) || file.size === 0) return { error: "请上传珠子照片" };
  const image = await saveImage(file);
  if ("error" in image) return { error: image.error };
  await put("beads", {
    id: crypto.randomUUID(),
    shopId: user.shop.id,
    ...parsed.data,
    imagePath: image.path,
    createdAt: new Date().toISOString(),
  } satisfies BeadRow);
  return {};
}

export async function updateBead(id: string, formData: FormData): Promise<{ error?: string }> {
  const user = await currentUser();
  if (!user?.shop) return { error: "只有手艺人可以修改珠子" };
  const bead = await get<BeadRow>("beads", id);
  if (!bead || bead.shopId !== user.shop.id) return { error: "找不到这颗珠子" };
  const parsed = readBeadFields(formData);
  if ("error" in parsed) return { error: parsed.error };
  const file = formData.get("image");
  let imagePath = bead.imagePath;
  if (file instanceof File && file.size > 0) {
    const image = await saveImage(file);
    if ("error" in image) return { error: image.error };
    imagePath = image.path;
  }
  await put("beads", { ...bead, ...parsed.data, imagePath });
  return {};
}

export async function deleteBead(id: string) {
  const user = await currentUser();
  if (!user?.shop) return { error: "只有手艺人可以删除珠子" };
  const bead = await get<BeadRow>("beads", id);
  if (!bead || bead.shopId !== user.shop.id) return { error: "找不到这颗珠子" };
  await remove("beads", id);
  if (bead.imagePath.startsWith("idb:")) await remove("images", bead.imagePath.slice(4));
  return { ok: true as const };
}

export async function getDesignForUser(id: string, userId: string) {
  const design = await get<DesignRow>("designs", id);
  if (!design || design.userId !== userId) return null;
  return toDesign(design);
}

export async function getDesignByToken(token: string) {
  const designs = await all<DesignRow>("designs");
  const design = designs.find((item) => item.shareToken === token);
  return design ? toDesign(design) : null;
}

export async function listMyDesigns(userId: string) {
  const designs = await all<DesignRow>("designs");
  const mine = designs.filter((design) => design.userId === userId).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  return Promise.all(mine.map(toDesign));
}

export async function saveDesign(input: { id?: string; title: string; type: StrandType; targetMm: number; beadIds: string[] }) {
  const user = await currentUser();
  if (!user) return { ok: false as const, error: "登录后才能保存。" };
  if (user.role !== "customer") return { ok: false as const, error: "下单和保存请使用顾客账号。" };
  const title = input.title.trim().slice(0, 40) || (input.type === "necklace" ? "未命名项链" : "未命名手串");
  if (input.type !== "bracelet" && input.type !== "necklace") return { ok: false as const, error: "请选择手串或项链" };
  if (!Number.isFinite(input.targetMm) || input.targetMm < 80 || input.targetMm > 2000) return { ok: false as const, error: "长度看起来不对" };
  if (input.beadIds.length < 1 || input.beadIds.length > 120) return { ok: false as const, error: "请先串上 1 到 120 颗珠子" };
  const beads = await all<BeadRow>("beads");
  const byId = new Map(beads.map((bead) => [bead.id, bead]));
  const ordered = input.beadIds.map((id) => byId.get(id));
  if (ordered.some((bead) => !bead)) return { ok: false as const, error: "有珠子已经下架，请换一颗" };
  const picked = ordered as BeadRow[];
  const shopIds = new Set(picked.map((bead) => bead.shopId));
  if (shopIds.size !== 1) return { ok: false as const, error: "一条设计请使用同一位匠人的珠子" };
  const items = picked.map((bead, position) => itemFrom(bead, position));
  const now = new Date().toISOString();
  if (input.id) {
    const existing = await get<DesignRow>("designs", input.id);
    if (!existing || existing.userId !== user.id) return { ok: false as const, error: "找不到这条设计" };
    await put("designs", { ...existing, title, type: input.type, targetMm: input.targetMm, shopId: picked[0].shopId, items, updatedAt: now });
    return { ok: true as const, id: existing.id, shareToken: existing.shareToken };
  }
  const created: DesignRow = {
    id: crypto.randomUUID(),
    userId: user.id,
    shopId: picked[0].shopId,
    title,
    type: input.type,
    targetMm: input.targetMm,
    shareToken: crypto.randomUUID().replace(/-/g, "").slice(0, 12),
    items,
    createdAt: now,
    updatedAt: now,
  };
  await put("designs", created);
  return { ok: true as const, id: created.id, shareToken: created.shareToken };
}

export async function deleteDesign(id: string) {
  const user = await currentUser();
  if (!user) return { error: "请先登录" };
  const design = await get<DesignRow>("designs", id);
  if (!design || design.userId !== user.id) return { error: "找不到这条设计" };
  const orders = await all<OrderRow>("orders");
  if (orders.some((order) => order.designId === id)) return { error: "已经下过单的设计先留着，方便对上订单。" };
  await remove("designs", id);
  return { ok: true as const };
}

export async function cloneDesign(token: string) {
  const user = await currentUser();
  if (!user) return { error: "请先登录", needLogin: true as const };
  if (user.role !== "customer") return { error: "复制设计请使用顾客账号" };
  const designs = await all<DesignRow>("designs");
  const source = designs.find((design) => design.shareToken === token);
  if (!source) return { error: "找不到这串设计" };
  if (source.userId === user.id) return { ok: true as const, id: source.id };
  const now = new Date().toISOString();
  const created: DesignRow = {
    ...source,
    id: crypto.randomUUID(),
    userId: user.id,
    title: `复制 · ${source.title}`.slice(0, 40),
    shareToken: crypto.randomUUID().replace(/-/g, "").slice(0, 12),
    createdAt: now,
    updatedAt: now,
  };
  await put("designs", created);
  return { ok: true as const, id: created.id };
}

function phoneOk(value: string) {
  const digits = value.replace(/\D/g, "");
  return digits.length >= 6 && digits.length <= 20;
}

export async function createOrder(input: { designId: string; contactName: string; contactPhone: string; contactWechat: string; note: string }) {
  const user = await currentUser();
  if (!user) return { ok: false as const, error: "请先登录再提交给匠人" };
  if (user.role !== "customer") return { ok: false as const, error: "提交订单请使用顾客账号" };
  const contactName = input.contactName.trim();
  const contactPhone = input.contactPhone.trim();
  if (!contactName || contactName.length > 20) return { ok: false as const, error: "请填写怎么称呼你" };
  if (!phoneOk(contactPhone)) return { ok: false as const, error: "请填写能联系上的手机号" };
  const design = await get<DesignRow>("designs", input.designId);
  if (!design || design.userId !== user.id || design.items.length === 0) return { ok: false as const, error: "请先保存设计" };
  const counts = new Map<string, number>();
  for (const item of design.items) counts.set(item.beadId, (counts.get(item.beadId) ?? 0) + 1);
  const beads = await all<BeadRow>("beads");
  for (const [beadId, count] of counts) {
    const bead = beads.find((item) => item.id === beadId);
    if (!bead) return { ok: false as const, error: "有珠子已经下架，请改一下设计再提交" };
    if (bead.stock < count) return { ok: false as const, error: `「${bead.name}」库存只有 ${bead.stock} 颗` };
  }
  for (const [beadId, count] of counts) {
    const bead = beads.find((item) => item.id === beadId)!;
    await put("beads", { ...bead, stock: bead.stock - count });
  }
  const order: OrderRow = {
    id: crypto.randomUUID(),
    designId: design.id,
    customerId: user.id,
    shopId: design.shopId,
    contactName,
    contactPhone,
    contactWechat: input.contactWechat.trim().slice(0, 40),
    note: input.note.trim().slice(0, 500),
    status: "pending",
    totalCents: design.items.reduce((sum, item) => sum + item.priceCents, 0),
    createdAt: new Date().toISOString(),
  };
  await put("orders", order);
  return { ok: true as const, orderId: order.id };
}

export async function listCustomerOrders(userId: string) {
  const orders = await all<OrderRow>("orders");
  const mine = orders.filter((order) => order.customerId === userId).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const views = await Promise.all(mine.map(toOrder));
  return views.filter((order): order is OrderView => Boolean(order));
}

export async function getCustomerOrder(id: string, userId: string) {
  const order = await get<OrderRow>("orders", id);
  if (!order || order.customerId !== userId) return null;
  return toOrder(order);
}

export async function listShopOrders(shopId: string) {
  const orders = await all<OrderRow>("orders");
  const mine = orders.filter((order) => order.shopId === shopId).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const views = await Promise.all(mine.map(toOrder));
  return views.filter((order): order is OrderView => Boolean(order));
}

export async function getShopOrder(id: string, shopId: string) {
  const order = await get<OrderRow>("orders", id);
  if (!order || order.shopId !== shopId) return null;
  return toOrder(order);
}

export async function shopStats(shopId: string) {
  const [beads, orders] = await Promise.all([all<BeadRow>("beads"), all<OrderRow>("orders")]);
  return {
    beads: beads.filter((bead) => bead.shopId === shopId).length,
    pending: orders.filter((order) => order.shopId === shopId && order.status === "pending").length,
    lowStock: beads.filter((bead) => bead.shopId === shopId && bead.stock <= 5).length,
  };
}

export async function updateOrderStatus(orderId: string, status: string) {
  const user = await currentUser();
  if (!user?.shop) return { error: "只有手艺人可以更新订单" };
  const order = await get<OrderRow>("orders", orderId);
  if (!order || order.shopId !== user.shop.id) return { error: "找不到订单" };
  const next = STATUS_ACTIONS[order.status] ?? [];
  if (!next.some((item) => item.status === status)) return { error: "不能改成这个状态" };
  if (status === "cancelled") {
    const design = await get<DesignRow>("designs", order.designId);
    if (design) {
      const counts = new Map<string, number>();
      for (const item of design.items) counts.set(item.beadId, (counts.get(item.beadId) ?? 0) + 1);
      for (const [beadId, count] of counts) {
        const bead = await get<BeadRow>("beads", beadId);
        if (bead) await put("beads", { ...bead, stock: bead.stock + count });
      }
    }
  }
  await put("orders", { ...order, status });
  return { ok: true as const };
}

export async function updateShop(formData: FormData) {
  const user = await currentUser();
  if (!user?.shop) return { error: "只有手艺人可以改店铺" };
  const name = String(formData.get("name") ?? "").trim();
  const artisanName = String(formData.get("artisanName") ?? "").trim();
  const location = String(formData.get("location") ?? "").trim();
  const bio = String(formData.get("bio") ?? "").trim();
  if (!name || name.length > 30) return { error: "请填写 30 字以内的店名" };
  if (!artisanName || artisanName.length > 20) return { error: "请填写你的名字" };
  if (location.length > 20) return { error: "地点太长了" };
  if (bio.length > 200) return { error: "简介请控制在 200 字以内" };
  const shop = await get<ShopRow>("shops", user.shop.id);
  const row = await get<UserRow>("users", user.id);
  if (!shop || !row) return { error: "找不到店铺" };
  await put("shops", { ...shop, name, location, bio });
  await put("users", { ...row, name: artisanName });
  notifyAuth();
  return { ok: true as const };
}

export async function getShopProfile(shopId: string) {
  const shop = await get<ShopRow>("shops", shopId);
  const user = shop ? await get<UserRow>("users", shop.userId) : undefined;
  if (!shop || !user) return null;
  return { name: shop.name, location: shop.location, bio: shop.bio, artisanName: user.name };
}
