import { Category, Product } from "./types";
import {
  fetchAllCustomProducts,
  fetchAllProductOverrides,
  ProductOverride,
} from "./siteSettings";

interface CompactProduct {
  id: string;
  n: string;
  s: string;
  d: string;
  cid: string;
  cn: string;
  cs: string;
  sub: string;
  b: string;
  p: number;
  cp: number;
  k: string;
  st: number;
  img: string;
  kf: string[];
  f: number;
}

let cachedCatalog: Product[] | null = null;
let catalogPromise: Promise<Product[]> | null = null;
let cachedRawCatalog: Product[] | null = null;
let rawCatalogPromise: Promise<Product[]> | null = null;

export function invalidateCatalogCache() {
  cachedCatalog = null;
  catalogPromise = null;
  cachedRawCatalog = null;
  rawCatalogPromise = null;
}

let cachedCategoriesData: { categories: Category[]; totalProducts: number } | null = null;
let categoriesPromise: Promise<{ categories: Category[]; totalProducts: number }> | null = null;

function expandProduct(c: CompactProduct): Product {
  return {
    id: c.id,
    name: c.n,
    slug: c.s,
    description: c.d,
    category_id: c.cid,
    category_name: c.cn,
    category_slug: c.cs,
    subcategory_slug: c.sub || null,
    brand: c.b || null,
    price: c.p,
    compare_price: c.cp || null,
    sku: c.k || null,
    stock: c.st,
    low_stock_threshold: 5,
    image_url: c.img,
    key_features: JSON.stringify(c.kf || []),
    is_featured: c.f,
    is_published: 1,
  };
}

export async function loadCategories(): Promise<{
  categories: Category[];
  totalProducts: number;
}> {
  if (cachedCategoriesData) return cachedCategoriesData;
  if (!categoriesPromise) {
    categoriesPromise = fetch("/data/categories.json")
      .then((r) => r.json())
      .then((data) => {
        cachedCategoriesData = {
          categories: data.categories || [],
          totalProducts: data.totalProducts || 0,
        };
        return cachedCategoriesData;
      })
      .catch(() => ({ categories: [], totalProducts: 0 }));
  }
  return categoriesPromise;
}

function applyOverride(
  p: Product,
  ov?: ProductOverride
): Product & { is_deleted?: number } {
  if (!ov) return p;
  return {
    ...p,
    ...(typeof ov.price === "number" ? { price: ov.price } : {}),
    ...(ov.compare_price !== undefined ? { compare_price: ov.compare_price } : {}),
    ...(typeof ov.stock === "number" ? { stock: ov.stock } : {}),
    ...(typeof ov.is_featured === "number" ? { is_featured: ov.is_featured } : {}),
    ...(typeof ov.is_published === "number" ? { is_published: ov.is_published } : {}),
    ...(typeof ov.is_deleted === "number" ? { is_deleted: ov.is_deleted } : {}),
    ...(ov.name ? { name: ov.name } : {}),
    ...(ov.description !== undefined ? { description: ov.description } : {}),
    ...(ov.brand !== undefined ? { brand: ov.brand } : {}),
    ...(ov.category_id ? { category_id: ov.category_id } : {}),
    ...(ov.category_name ? { category_name: ov.category_name } : {}),
    ...(ov.category_slug ? { category_slug: ov.category_slug } : {}),
    ...(ov.sku !== undefined ? { sku: ov.sku } : {}),
    ...(ov.image_url ? { image_url: ov.image_url } : {}),
    ...(ov.key_features !== undefined ? { key_features: ov.key_features } : {}),
  };
}

export async function loadRawCatalog(): Promise<Product[]> {
  if (cachedRawCatalog) return cachedRawCatalog;
  if (!rawCatalogPromise) {
    rawCatalogPromise = Promise.all([
      fetch("/data/catalog.json").then((r) => r.json() as Promise<CompactProduct[]>),
      fetchAllProductOverrides(),
      fetchAllCustomProducts(),
    ])
      .then(([rows, overrides, customProducts]) => {
        const baseProducts = rows
          .map((row) => applyOverride(expandProduct(row), overrides[row.id]))
          .filter((p) => p.is_deleted !== 1);
        cachedRawCatalog = [...customProducts, ...baseProducts];
        return cachedRawCatalog;
      })
      .catch(() => []);
  }
  return rawCatalogPromise;
}

export async function loadCatalog(): Promise<Product[]> {
  if (cachedCatalog) return cachedCatalog;
  if (!catalogPromise) {
    catalogPromise = loadRawCatalog()
      .then((rows) => {
        cachedCatalog = rows.filter((p) => p.is_published !== 0);
        return cachedCatalog;
      })
      .catch(() => []);
  }
  return catalogPromise;
}

/**
 * Smart Search scoring across 11,029+ Star Tech products:
 * Ranks exact phrase matches highest, then all-token title matches,
 * then brand/category/SKU matches, then prefix/fuzzy matches.
 */
export function smartSearchProducts(
  products: Product[],
  query: string
): Array<{ product: Product; score: number }> {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const tokens = q.split(/\s+/).filter((t) => t.length > 0).slice(0, 6);
  if (tokens.length === 0) return [];

  const scored: Array<{ product: Product; score: number }> = [];

  for (let i = 0; i < products.length; i++) {
    const p = products[i];
    const nameLower = p.name.toLowerCase();
    const brandLower = (p.brand || "").toLowerCase();
    const catLower = (p.category_name || "").toLowerCase();
    const skuLower = (p.sku || "").toLowerCase();
    const descLower = (p.description || "").toLowerCase();

    let score = 0;
    let matchedTokens = 0;

    if (nameLower.includes(q)) score += 120;
    if (skuLower === q) score += 150;
    if (brandLower === q) score += 90;

    for (const tok of tokens) {
      let tokHit = false;
      if (nameLower.includes(tok)) {
        score += nameLower.startsWith(tok) ? 45 : 30;
        tokHit = true;
      }
      if (brandLower.includes(tok)) {
        score += 22;
        tokHit = true;
      }
      if (catLower.includes(tok)) {
        score += 14;
        tokHit = true;
      }
      if (skuLower.includes(tok)) {
        score += 35;
        tokHit = true;
      }
      if (descLower.includes(tok)) {
        score += 8;
        tokHit = true;
      }
      if (tokHit) matchedTokens++;
    }

    // Require all tokens to match if <= 3 tokens, or at least ceil(len * 0.7) for long queries
    const minNeeded = tokens.length <= 2 ? tokens.length : Math.ceil(tokens.length * 0.65);
    if (matchedTokens >= minNeeded && score > 0) {
      if (p.stock > 0) score += 5;
      if (p.is_featured === 1) score += 3;
      scored.push({ product: p, score });
    }
  }

  scored.sort((a, b) => b.score - a.score);
  return scored;
}

export interface CatalogQueryOptions {
  category?: string;
  subcategory?: string;
  brand?: string;
  search?: string;
  sort?: string;
  minPrice?: number | null;
  maxPrice?: number | null;
  inStock?: boolean;
  page?: number;
  limit?: number;
}

export async function queryCatalog(opts: CatalogQueryOptions) {
  const all = await loadCatalog();
  const catFilter = opts.category && opts.category !== "all" ? opts.category.toLowerCase() : null;
  const subFilter = opts.subcategory && opts.subcategory !== "all" ? opts.subcategory.toLowerCase() : null;
  const subKeyword = subFilter ? subFilter.replace(/-/g, " ") : null;
  const brandFilter = opts.brand && opts.brand !== "all" ? opts.brand.toLowerCase() : null;

  // Step 1: Category + Subcategory + Price + Stock filtering
  let baseFiltered = all.filter((p) => {
    if (catFilter && (p.category_slug || "").toLowerCase() !== catFilter && p.category_id.toLowerCase() !== catFilter) {
      return false;
    }
    if (subFilter && subKeyword) {
      const matchSub =
        (p.subcategory_slug || "").toLowerCase() === subFilter ||
        p.slug.toLowerCase().includes(subFilter) ||
        p.name.toLowerCase().includes(subKeyword);
      if (!matchSub) return false;
    }
    if (opts.inStock && p.stock <= 0) return false;
    if (opts.minPrice != null && p.price < opts.minPrice) return false;
    if (opts.maxPrice != null && opts.maxPrice > 0 && p.price > opts.maxPrice) return false;
    return true;
  });

  // Step 2: Smart Search if query present
  let searchScoreMap: Map<string, number> | null = null;
  if (opts.search && opts.search.trim().length > 0) {
    const ranked = smartSearchProducts(baseFiltered, opts.search);
    searchScoreMap = new Map(ranked.map((r) => [r.product.id, r.score]));
    baseFiltered = ranked.map((r) => r.product);
  }

  // Brand facets before brand filter
  const brandCounts = new Map<string, number>();
  for (const p of baseFiltered) {
    if (p.brand) {
      brandCounts.set(p.brand, (brandCounts.get(p.brand) || 0) + 1);
    }
  }
  const brands = Array.from(brandCounts.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 24);

  // Step 3: Brand filter
  const finalFiltered = brandFilter
    ? baseFiltered.filter((p) => (p.brand || "").toLowerCase() === brandFilter)
    : baseFiltered;

  // Step 4: Sort
  const sorted = [...finalFiltered];
  switch (opts.sort) {
    case "price-asc":
      sorted.sort((a, b) => a.price - b.price);
      break;
    case "price-desc":
      sorted.sort((a, b) => b.price - a.price);
      break;
    case "savings-desc":
      sorted.sort(
        (a, b) =>
          (b.compare_price || b.price) - b.price - ((a.compare_price || a.price) - a.price)
      );
      break;
    case "name-asc":
      sorted.sort((a, b) => a.name.localeCompare(b.name));
      break;
    default:
      if (searchScoreMap) {
        sorted.sort((a, b) => (searchScoreMap!.get(b.id) || 0) - (searchScoreMap!.get(a.id) || 0));
      } else {
        sorted.sort((a, b) => (b.is_featured || 0) - (a.is_featured || 0));
      }
      break;
  }

  const limit = opts.limit || 32;
  const page = Math.max(1, opts.page || 1);
  const total = sorted.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const safePage = Math.min(page, totalPages);
  const offset = (safePage - 1) * limit;

  return {
    products: sorted.slice(offset, offset + limit),
    brands,
    pagination: {
      page: safePage,
      limit,
      total,
      totalPages,
    },
  };
}

export async function getProductBySlug(slug: string): Promise<{
  product: Product | null;
  related: Product[];
}> {
  const all = await loadCatalog();
  const product = all.find((p) => p.slug === slug) || null;
  if (!product) return { product: null, related: [] };

  const related = all
    .filter((p) => p.category_id === product.category_id && p.slug !== slug && p.stock > 0)
    .slice(0, 8);

  return { product, related };
}
