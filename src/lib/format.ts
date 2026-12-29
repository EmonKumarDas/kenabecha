import { ProductSpecGroup, SubcategoryItem } from "./types";

export function formatBDT(amount: number | null | undefined): string {
  if (amount === null || amount === undefined || Number.isNaN(Number(amount))) {
    return "৳0";
  }
  return `৳${Math.round(Number(amount)).toLocaleString("en-IN")}`;
}

export function getSavingsInfo(price: number, comparePrice?: number | null) {
  const orig = comparePrice && comparePrice > price ? Math.round(comparePrice) : Math.round(price / 0.87);
  const current = Math.round(price);
  const saved = Math.max(0, orig - current);
  const percent = orig > 0 ? Math.round((saved / orig) * 100) : 13;
  return {
    originalPrice: orig,
    discountedPrice: current,
    savedAmount: saved,
    percent: percent || 13,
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
