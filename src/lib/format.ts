import { ProductSpecGroup, SubcategoryItem } from "./types";

export function formatBDT(amount: number | null | undefined): string {
  if (amount === null || amount === undefined || Number.isNaN(Number(amount))) {
    return "৳0";
  }
  return `৳${Math.round(Number(amount)).toLocaleString("en-IN")}`;
}

export function getSavingsInfo(price: number, comparePrice?: number | null) {
  const current = Math.round(price);
  const orig = comparePrice && comparePrice > current ? Math.round(comparePrice) : current;
  const saved = Math.max(0, orig - current);
  const percent = orig > 0 && saved > 0 ? Math.round((saved / orig) * 100) : 0;
  return {
    originalPrice: orig,
    discountedPrice: current,
    savedAmount: saved,
    percent,
  };
}

export interface CableMeterInfo {
  isMeterCable: boolean;
  totalMeters: number;
  pricePerMeter: number;
  presets: number[];
}

export function getCableMeterInfo(product: {
  name: string;
  description?: string | null;
  price: number;
}): CableMeterInfo {
  const text = `${product.name} ${product.description || ""}`;
  const looksLikeCable = /\b(cable|utp|stp|cat[-\s]?[567][ea]?|fiber|coaxial|patch\s*cord|wire)\b/i.test(
    text
  );
  if (!looksLikeCable || product.price <= 0) {
    return { isMeterCable: false, totalMeters: 1, pricePerMeter: product.price, presets: [] };
  }

  const matches = Array.from(text.matchAll(/(\d{2,4})\s*(?:m\b|meter|metre)/gi));
  const lengths = matches
    .map((m) => Number(m[1]))
    .filter((n) => Number.isFinite(n) && n >= 50 && n <= 2000);

  if (lengths.length === 0) {
    return { isMeterCable: false, totalMeters: 1, pricePerMeter: product.price, presets: [] };
  }

  const totalMeters = Math.max(...lengths);
  const pricePerMeter = Math.max(1, Math.round(product.price / totalMeters));
  const rawPresets = [10, 25, 50, 100, totalMeters].filter((n) => n <= totalMeters);
  const presets = Array.from(new Set(rawPresets)).sort((a, b) => a - b);

  return {
    isMeterCable: true,
    totalMeters,
    pricePerMeter,
    presets,
  };
}

export function parseKeyFeatures(raw?: string | null, fallbackDesc?: string): string[] {
  if (raw) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed.filter((x) => typeof x === "string" && x.trim().length > 0);
      }
    } catch {
      // ignore
    }
  }
  if (fallbackDesc) {
    return fallbackDesc
      .split("•")
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 4);
  }
  return [];
}

export function parseSubcategories(raw?: string | null): SubcategoryItem[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.filter((x) => x && typeof x.name === "string" && typeof x.slug === "string");
    }
  } catch {
    // ignore
  }
  return [];
}

export function parseSpecs(raw?: string | null): ProductSpecGroup[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed;
  } catch {
    // ignore
  }
  return [];
}

export function parseGallery(raw?: string | null, primary?: string): string[] {
  const set = new Set<string>();
  if (primary) set.add(primary);
  if (raw) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        for (const u of parsed) {
          if (typeof u === "string" && u.trim()) set.add(u.trim());
        }
      }
    } catch {
      // ignore
    }
  }
  return Array.from(set);
}
