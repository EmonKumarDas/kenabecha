import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
} from "firebase/firestore";
import { db } from "./firebase";
import { Product } from "./types";

export const ADMIN_EMAILS = [
  "emondas457@gmail.com",
  "kenabechactg@gmail.com",
] as const;

export function isAdminEmail(email?: string | null): boolean {
  if (!email) return false;
  return ADMIN_EMAILS.includes(email.toLowerCase() as (typeof ADMIN_EMAILS)[number]);
}

export interface ProductOverride {
  id: string;
  price?: number;
  compare_price?: number | null;
  stock?: number;
  is_featured?: number;
  is_published?: number;
  is_deleted?: number;
  name?: string;
  description?: string;
  brand?: string | null;
  category_id?: string;
  category_name?: string;
  category_slug?: string;
  sku?: string | null;
  image_url?: string;
  key_features?: string;
  updatedAt?: string;
  updatedBy?: string;
}

export interface StorefrontSettings {
  storeName: string;
  announcementBadge: string;
  announcementText: string;
  showAnnouncement: boolean;
  phonePrimary: string;
  phonesText: string;
  email: string;
  address: string;
  insideDhakaFee: number;
  outsideDhakaFee: number;
  freeShippingThreshold: number;
  footerTagline: string;
  heroBadge: string;
  heroTitle: string;
  heroSubtitle: string;
  heroCtaText: string;
  heroCtaLink: string;
}

export const DEFAULT_STOREFRONT_SETTINGS: StorefrontSettings = {
  storeName: "Kenabecha",
  announcementBadge: "OFFICIAL TECH STORE",
  announcementText: "All 11,029+ Star Tech products in stock at official prices!",
  showAnnouncement: true,
  phonePrimary: "01577742782",
  phonesText: "01577742782, +966539110196, 01834990022",
  email: "kenabechactg@gmail.com",
  address: "Multiplan Center, New Elephant Road, Dhaka-1205, Bangladesh",
  insideDhakaFee: 60,
  outsideDhakaFee: 120,
  freeShippingThreshold: 1500,
  footerTagline:
    "Bangladesh's trusted online destination for authentic laptops, desktops, PC components, monitors, smartphones, and electronics — featuring the complete Star Tech catalog.",
  heroBadge: "⚡ OFFICIAL TECH STORE",
  heroTitle: "Next-Gen Laptops & Ultrabooks\nAuthentic Hardware & Warranty",
  heroSubtitle:
    "Shop the entire Star Tech Bangladesh catalog — Gaming Laptops, MacBooks, Copilot+ PCs & Workstations with official warranty.",
  heroCtaText: "Explore Laptops",
  heroCtaLink: "/shop?category=laptop-notebook",
};

let cachedSettings: StorefrontSettings | null = null;
let settingsPromise: Promise<StorefrontSettings> | null = null;

export function invalidateSettingsCache() {
  cachedSettings = null;
  settingsPromise = null;
}

export async function loadStorefrontSettings(): Promise<StorefrontSettings> {
  if (cachedSettings) return cachedSettings;
  if (!settingsPromise) {
    settingsPromise = getDoc(doc(db, "site_settings", "storefront"))
      .then((snap) => {
        if (snap.exists()) {
          cachedSettings = {
            ...DEFAULT_STOREFRONT_SETTINGS,
            ...(snap.data() as Partial<StorefrontSettings>),
          };
        } else {
          cachedSettings = DEFAULT_STOREFRONT_SETTINGS;
        }
        return cachedSettings;
      })
      .catch(() => DEFAULT_STOREFRONT_SETTINGS);
  }
  return settingsPromise;
}

export async function saveStorefrontSettings(
  updates: Partial<StorefrontSettings>,
  adminEmail: string
): Promise<StorefrontSettings> {
  const next: StorefrontSettings = {
    ...(cachedSettings || DEFAULT_STOREFRONT_SETTINGS),
    ...updates,
  };
  await setDoc(
    doc(db, "site_settings", "storefront"),
    {
      ...next,
      updatedBy: adminEmail,
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );
  cachedSettings = next;
  settingsPromise = Promise.resolve(next);
  return next;
}

export async function fetchAllProductOverrides(): Promise<
  Record<string, ProductOverride>
> {
  try {
    const snap = await getDocs(collection(db, "product_overrides"));
    const map: Record<string, ProductOverride> = {};
    snap.forEach((docSnap) => {
      const data = docSnap.data() as ProductOverride;
      map[docSnap.id] = { ...data, id: docSnap.id };
    });
    return map;
  } catch {
    return {};
  }
}

export async function saveProductOverride(
  override: ProductOverride,
  adminEmail: string
): Promise<void> {
  await setDoc(
    doc(db, "product_overrides", override.id),
    {
      id: override.id,
      ...(typeof override.price === "number" ? { price: override.price } : {}),
      ...(override.compare_price !== undefined
        ? { compare_price: override.compare_price }
        : {}),
      ...(typeof override.stock === "number" ? { stock: override.stock } : {}),
      ...(typeof override.is_featured === "number"
        ? { is_featured: override.is_featured }
        : {}),
      ...(typeof override.is_published === "number"
        ? { is_published: override.is_published }
        : {}),
      ...(typeof override.is_deleted === "number"
        ? { is_deleted: override.is_deleted }
        : {}),
      ...(override.name ? { name: override.name } : {}),
      ...(override.description !== undefined
        ? { description: override.description }
        : {}),
      ...(override.brand !== undefined ? { brand: override.brand } : {}),
      ...(override.category_id ? { category_id: override.category_id } : {}),
      ...(override.category_name ? { category_name: override.category_name } : {}),
      ...(override.category_slug ? { category_slug: override.category_slug } : {}),
      ...(override.sku !== undefined ? { sku: override.sku } : {}),
      ...(override.image_url ? { image_url: override.image_url } : {}),
      ...(override.key_features !== undefined
        ? { key_features: override.key_features }
        : {}),
      updatedBy: adminEmail,
      updatedAt: new Date().toISOString(),
    },
    { merge: true }
  );
}

export async function removeProductOverride(productId: string): Promise<void> {
  await deleteDoc(doc(db, "product_overrides", productId));
}

export async function fetchAllCustomProducts(): Promise<Product[]> {
  try {
    const snap = await getDocs(collection(db, "custom_products"));
    const list: Product[] = [];
    snap.forEach((d) => {
      const data = d.data() as Product;
      list.push({ ...data, id: d.id });
    });
    return list;
  } catch {
    return [];
  }
}

export async function saveCustomProduct(
  product: Product,
  adminEmail: string
): Promise<void> {
  const now = new Date().toISOString();
  await setDoc(
    doc(db, "custom_products", product.id),
    {
      ...product,
      updatedBy: adminEmail,
      updated_at: now,
      created_at: product.created_at || now,
    },
    { merge: true }
  );
}

export async function deleteCustomProduct(productId: string): Promise<void> {
  await deleteDoc(doc(db, "custom_products", productId));
}

export type AdminLogCategory = "product" | "order" | "storefront" | "inbox";

export interface AdminLogEntry {
  id?: string;
  action: string;
  category: AdminLogCategory;
  summary: string;
  targetId?: string;
  before?: Record<string, unknown> | null;
  after?: Record<string, unknown> | null;
  actorEmail: string;
  createdAt: string;
}

export async function writeAdminLog(
  entry: Omit<AdminLogEntry, "id" | "createdAt">
): Promise<AdminLogEntry> {
  const createdAt = new Date().toISOString();
  const payload = {
    action: entry.action,
    category: entry.category,
    summary: entry.summary,
    targetId: entry.targetId || "",
    before: entry.before || null,
    after: entry.after || null,
    actorEmail: entry.actorEmail,
    createdAt,
  };
  try {
    const ref = await addDoc(collection(db, "admin_logs"), payload);
    return { id: ref.id, ...payload };
  } catch (err) {
    console.error("Failed to write admin log:", err);
    return { id: `local_${Date.now()}`, ...payload };
  }
}

export async function fetchAdminLogs(maxRows = 150): Promise<AdminLogEntry[]> {
  try {
    const snap = await getDocs(
      query(
        collection(db, "admin_logs"),
        orderBy("createdAt", "desc"),
        limit(maxRows)
      )
    );
    const list: AdminLogEntry[] = [];
    snap.forEach((d) => {
      list.push({ id: d.id, ...(d.data() as Omit<AdminLogEntry, "id">) });
    });
    return list;
  } catch {
    return [];
  }
}
