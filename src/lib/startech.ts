import { getDatabase } from "./db";
import { ProductSpecGroup } from "./types";

export const STARTECH_BASE_URL = "https://www.startech.com.bd";
export const DISCOUNT_PERCENT = 13;
export const DISCOUNT_MULTIPLIER = (100 - DISCOUNT_PERCENT) / 100; // 0.87

const FETCH_HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
  "Accept-Language": "en-US,en;q=0.9",
};

export function applyDiscount13(originalPrice: number): {
  price: number;
  comparePrice: number;
  savings: number;
} {
  if (!originalPrice || originalPrice <= 0 || !Number.isFinite(originalPrice)) {
    return { price: 0, comparePrice: 0, savings: 0 };
  }
  const comparePrice = Math.round(originalPrice);
  const price = Math.max(1, Math.round(comparePrice * DISCOUNT_MULTIPLIER));
  return {
    price,
    comparePrice,
    savings: comparePrice - price,
  };
}

export function decodeHtmlEntities(str: string): string {
  return str
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#039;/g, "'")
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ")
    .replace(/\r/g, "")
    .trim();
}

export function stripTags(html: string): string {
  return decodeHtmlEntities(
    html
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<\/p>/gi, "\n\n")
      .replace(/<\/li>/gi, "\n")
      .replace(/<[^>]+>/g, "")
  )
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function upgradeStarTechImage(url: string): string {
  if (!url) return "/images/loading-animation.png";
  // Keep 500x500 high-res cache URL for sharp product display
  return url.replace("-228x228.webp", "-500x500.webp").replace("-228x228.jpg", "-500x500.jpg").replace("-228x228.png", "-500x500.png");
}

export function extractBrandFromName(name: string): string {
  const clean = name.trim();
  if (!clean) return "Tech";
  const firstWord = clean.split(/\s+/)[0];
  if (!firstWord || firstWord.length < 2) return "Tech";
  return firstWord.replace(/[^a-zA-Z0-9-]/g, "");
}

export interface ParsedStarTechListItem {
  stId: string | null;
  name: string;
  slug: string;
  sourceUrl: string;
  imageUrl: string;
  thumbUrl: string;
  keyFeatures: string[];
  originalPrice: number;
  discountedPrice: number;
  inStock: boolean;
  statusText: string;
  brand: string;
}

export function parseStarTechListingHtml(html: string): {
  items: ParsedStarTechListItem[];
  totalItems: number;
  totalPages: number;
} {
  const items: ParsedStarTechListItem[] = [];
  const blocks = html.split(/<div class="p-item(?:\s[^"]*)?"/);

  for (let i = 1; i < blocks.length; i++) {
    const block = blocks[i];

    // Name & URL
    const nameLinkMatch =
      block.match(/<h4 class="p-item-name">\s*<a[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/i) ||
      block.match(/<a[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/i);
    if (!nameLinkMatch) continue;

    const sourceUrl = nameLinkMatch[1].trim();
    const rawSlug = sourceUrl.replace(/^https?:\/\/www\.startech\.com\.bd\//i, "").split(/[?#]/)[0].replace(/^\/+|\/+$/g, "");
    const slug = rawSlug.replace(/\//g, "-");
    const name = stripTags(nameLinkMatch[2]);
    if (!slug || !name) continue;

    // Image
    const imgMatch = block.match(/<div class="p-item-img">[\s\S]*?<img[^>]*src="([^"]+)"/i);
    const thumbUrl = imgMatch ? imgMatch[1].trim() : "";
    const imageUrl = upgradeStarTechImage(thumbUrl);

    // Product numeric ID from cart.add('12345') or compare.add('12345')
    const idMatch =
      block.match(/cart\.add\(\s*'(\d+)'/i) || block.match(/compare\.add\(\s*'(\d+)'/i);
    const stId = idMatch ? idMatch[1] : null;

    // Key features bullets
    const keyFeatures: string[] = [];
    const shortDescMatch = block.match(/<div class="short-description">([\s\S]*?)<\/div>/i);
    if (shortDescMatch) {
      const liMatches = shortDescMatch[1].matchAll(/<li[^>]*>([\s\S]*?)<\/li>/gi);
      for (const li of liMatches) {
        const text = stripTags(li[1]);
        if (text && !text.toLowerCase().includes("view more info")) {
          keyFeatures.push(text);
        }
      }
    }

    // Price extraction: prefer .price-new, else first numeric span inside .p-item-price
    let originalPrice = 0;
    let statusText = "In Stock";

    const priceBoxMatch = block.match(/<div class="p-item-price">([\s\S]*?)<\/div>/i);
    if (priceBoxMatch) {
      const priceBox = priceBoxMatch[1];
      const priceNewMatch = priceBox.match(/class="price-new"[^>]*>([\d,]+)\s*৳/i);
      const anyPriceMatch = priceBox.match(/>([\d,]+)\s*৳/i) || priceBox.match(/([\d,]+)\s*৳/);
      const rawNumStr = priceNewMatch ? priceNewMatch[1] : anyPriceMatch ? anyPriceMatch[1] : null;
      if (rawNumStr) {
        originalPrice = parseInt(rawNumStr.replace(/,/g, ""), 10) || 0;
      } else {
        const txt = stripTags(priceBox);
        if (txt) statusText = txt;
      }
    }

    // Stock status check
    const hasBuyBtn = /btn-add-cart|shopping_cart/i.test(block);
    const stockBadgeMatch = block.match(/class="st-btn stock-status"[^>]*>([\s\S]*?)<\/span>/i);
    if (stockBadgeMatch) {
      const badgeTxt = stripTags(stockBadgeMatch[1]);
      if (badgeTxt) statusText = badgeTxt;
    }

    const inStock = originalPrice > 0 && (hasBuyBtn || statusText.toLowerCase() === "in stock");
    const { price: discountedPrice } = applyDiscount13(originalPrice);

    items.push({
      stId,
      name,
      slug,
      sourceUrl,
      imageUrl,
      thumbUrl,
      keyFeatures,
      originalPrice,
      discountedPrice,
      inStock,
      statusText: inStock ? "In Stock" : statusText || "Out Of Stock",
      brand: extractBrandFromName(name),
    });
  }

  const pagMatch = html.match(/Showing\s+\d+\s+to\s+\d+\s+of\s+(\d+)\s+\((\d+)\s+Pages?\)/i);
  const totalItems = pagMatch ? parseInt(pagMatch[1], 10) : items.length;
  const totalPages = pagMatch ? parseInt(pagMatch[2], 10) : 1;

  return { items, totalItems, totalPages };
}

export interface ParsedStarTechProductDetail {
  name: string;
  slug: string;
  brand: string | null;
  productCode: string | null;
  statusText: string;
  originalPrice: number;
  discountedPrice: number;
  mainImage: string;
  gallery: string[];
  keyFeatures: string[];
  specs: ProductSpecGroup[];
  fullDescription: string;
}

export function parseStarTechProductDetailHtml(
  html: string,
  slug: string
): ParsedStarTechProductDetail | null {
  const h1Match = html.match(/<h1[^>]*itemprop="name"[^>]*>([\s\S]*?)<\/h1>/i) || html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
  if (!h1Match) return null;
  const name = stripTags(h1Match[1]);
  if (!name) return null;

  // Main image + gallery thumbnails
  const mainImgMatch =
    html.match(/class="main-img"[^>]*src="([^"]+)"/i) ||
    html.match(/meta\s+itemprop="image"\s+content="([^"]+)"/i);
  const mainImage = mainImgMatch ? upgradeStarTechImage(mainImgMatch[1]) : "";

  const gallerySet = new Set<string>();
  if (mainImage) gallerySet.add(mainImage);
  const thumbMatches = html.matchAll(/class="thumbnail"[^>]*href="([^"]+)"/gi);
  for (const tm of thumbMatches) {
    if (tm[1]) gallerySet.add(tm[1].trim());
  }

  // Product info table: Price, Status, Product Code, Brand
  let originalPrice = 0;
  let statusText = "In Stock";
  let productCode: string | null = null;
  let brand: string | null = null;

  const priceInsMatch = html.match(/product-price[^>]*>\s*<ins>([\d,]+)\s*৳<\/ins>/i);
  const pricePlainMatch = html.match(/product-price[^>]*>([\d,]+)\s*৳/i);
  const metaPriceMatch = html.match(/meta\s+itemprop="price"\s+content="([\d.]+)"/i);

  if (priceInsMatch) {
    originalPrice = parseInt(priceInsMatch[1].replace(/,/g, ""), 10) || 0;
  } else if (pricePlainMatch) {
    originalPrice = parseInt(pricePlainMatch[1].replace(/,/g, ""), 10) || 0;
  } else if (metaPriceMatch) {
    originalPrice = Math.round(parseFloat(metaPriceMatch[1])) || 0;
  }

  const statusMatch = html.match(/product-status[^>]*>([\s\S]*?)<\/td>/i);
  if (statusMatch) {
    statusText = stripTags(statusMatch[1]) || statusText;
  }

  const codeMatch = html.match(/product-code[^>]*>([\s\S]*?)<\/td>/i);
  if (codeMatch) {
    const code = stripTags(codeMatch[1]);
    if (code) productCode = `ST-${code}`;
  }

  const brandMatch = html.match(/product-brand[^>]*>([\s\S]*?)<\/td>/i);
  if (brandMatch) {
    brand = stripTags(brandMatch[1]) || null;
  }

  // Key Features
  const keyFeatures: string[] = [];
  const shortDescMatch = html.match(/<div class="short-description"[^>]*>([\s\S]*?)<\/div>/i);
  if (shortDescMatch) {
    const liMatches = shortDescMatch[1].matchAll(/<li[^>]*>([\s\S]*?)<\/li>/gi);
    for (const li of liMatches) {
      const txt = stripTags(li[1]);
      if (txt && !txt.toLowerCase().includes("view more info")) {
        keyFeatures.push(txt);
      }
    }
  }

  // Specification Table
  const specs: ProductSpecGroup[] = [];
  const specSectionMatch = html.match(/<section[^>]*id="specification"[^>]*>([\s\S]*?)<\/section>/i) ||
    html.match(/id="specification"[^>]*>([\s\S]*?)<\/table>/i);
  if (specSectionMatch) {
    const tableHtml = specSectionMatch[0];
    // Split by heading-row or parse trs sequentially
    const trMatches = tableHtml.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi);
    let currentGroup: ProductSpecGroup = { group: "Specifications", items: [] };
    for (const tr of trMatches) {
      const rowHtml = tr[1];
      const headingMatch = rowHtml.match(/class="heading-row"[^>]*>([\s\S]*?)<\/td>/i);
      if (headingMatch) {
        if (currentGroup.items.length > 0) {
          specs.push(currentGroup);
        }
        currentGroup = {
          group: stripTags(headingMatch[1]) || "General",
          items: [],
        };
      } else {
        const nameMatch = rowHtml.match(/class="name"[^>]*>([\s\S]*?)<\/td>/i);
        const valMatch = rowHtml.match(/class="value"[^>]*>([\s\S]*?)<\/td>/i);
        if (nameMatch && valMatch) {
          const k = stripTags(nameMatch[1]);
          const v = stripTags(valMatch[1]);
          if (k && v) {
            currentGroup.items.push({ name: k, value: v });
          }
        }
      }
    }
    if (currentGroup.items.length > 0) {
      specs.push(currentGroup);
    }
  }

  // Full Description
  let fullDescription = "";
  const descMatch = html.match(/<div class="full-description"[^>]*>([\s\S]*?)<\/div>/i);
  if (descMatch) {
    fullDescription = stripTags(descMatch[1]);
  }

  const { price: discountedPrice } = applyDiscount13(originalPrice);

  return {
    name,
    slug,
    brand: brand || extractBrandFromName(name),
    productCode,
    statusText,
    originalPrice,
    discountedPrice,
    mainImage,
    gallery: Array.from(gallerySet),
    keyFeatures,
    specs,
    fullDescription,
  };
}

/**
 * Fetches live product specifications & details from Star Tech on demand
 * and persists/caches them into SQLite so checkout & repeat views are instant.
 */
export async function enrichOrImportProductBySlug(slug: string) {
  if (!/^[a-zA-Z0-9_-]{1,180}$/.test(slug)) {
    return null;
  }
  const db = getDatabase();
  const existing = db
    .prepare(
      `SELECT p.*, c.name as category_name, c.slug as category_slug
       FROM products p
       LEFT JOIN categories c ON p.category_id = c.id
       WHERE p.slug = ?`
    )
    .get(slug) as Record<string, unknown> | undefined;

  // If already enriched with specs_json, return immediately
  if (existing && existing.specs_json) {
    return existing;
  }

  try {
    const rawSource = existing?.source_url as string | undefined;
    const targetUrl =
      rawSource && rawSource.startsWith(`${STARTECH_BASE_URL}/`)
        ? rawSource
        : `${STARTECH_BASE_URL}/${encodeURIComponent(slug)}`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 7000);
    const res = await fetch(targetUrl, {
      headers: FETCH_HEADERS,
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (!res.ok) return existing || null;
    const html = await res.text();
    const parsed = parseStarTechProductDetailHtml(html, slug);
    if (!parsed) return existing || null;

    const summaryDesc =
      parsed.keyFeatures.length > 0
        ? parsed.keyFeatures.join(" • ")
        : parsed.fullDescription.slice(0, 320);

    if (existing) {
      db.prepare(
        `UPDATE products SET
          brand = coalesce(?, brand),
          sku = coalesce(?, sku),
          image_url = CASE WHEN ? != '' THEN ? ELSE image_url END,
          gallery_urls = ?,
          key_features = CASE WHEN ? != '[]' THEN ? ELSE key_features END,
          specs_json = ?,
          full_description = ?,
          description = CASE WHEN description IS NULL OR description = '' THEN ? ELSE description END,
          price = CASE WHEN ? > 0 THEN ? ELSE price END,
          compare_price = CASE WHEN ? > 0 THEN ? ELSE compare_price END,
          status_text = ?,
          updated_at = datetime('now')
         WHERE slug = ?`
      ).run(
        parsed.brand,
        parsed.productCode,
        parsed.mainImage,
        parsed.mainImage,
        JSON.stringify(parsed.gallery),
        JSON.stringify(parsed.keyFeatures),
        JSON.stringify(parsed.keyFeatures),
        JSON.stringify(parsed.specs),
        parsed.fullDescription,
        summaryDesc,
        parsed.discountedPrice,
        parsed.discountedPrice,
        parsed.originalPrice,
        parsed.originalPrice,
        parsed.statusText,
        slug
      );
    } else if (parsed.discountedPrice > 0) {
      const defaultCat = db
        .prepare("SELECT id FROM categories ORDER BY sort_order ASC LIMIT 1")
        .get() as { id: string } | undefined;
      const id = `prod_st_${parsed.productCode?.replace("ST-", "") || slug.slice(0, 24)}`;
      const inStock = parsed.statusText.toLowerCase().includes("in stock") ? 25 : 0;

      db.prepare(
        `INSERT OR IGNORE INTO products (
          id, name, slug, description, full_description, category_id, brand,
          price, compare_price, sku, stock, low_stock_threshold,
          image_url, gallery_urls, key_features, specs_json, source_url, status_text,
          is_featured, is_published
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 5, ?, ?, ?, ?, ?, ?, 0, 1)`
      ).run(
        id,
        parsed.name,
        slug,
        summaryDesc,
        parsed.fullDescription,
        defaultCat?.id || null,
        parsed.brand,
        parsed.discountedPrice,
        parsed.originalPrice,
        parsed.productCode,
        inStock,
        parsed.mainImage || "/images/loading-animation.png",
        JSON.stringify(parsed.gallery),
        JSON.stringify(parsed.keyFeatures),
        JSON.stringify(parsed.specs),
        targetUrl,
        parsed.statusText
      );
    }

    return db
      .prepare(
        `SELECT p.*, c.name as category_name, c.slug as category_slug
         FROM products p
         LEFT JOIN categories c ON p.category_id = c.id
         WHERE p.slug = ?`
      )
      .get(slug) as Record<string, unknown> | undefined;
  } catch {
    return existing || null;
  }
}

/**
 * Fetches a Star Tech subcategory page (e.g. /gaming-laptop, /iphone, /graphics-card)
 * on demand if not yet tagged in local SQLite, applies 13% discount, and caches into SQLite.
 */
export async function syncSubcategoryFromStarTech(
  subcategorySlug: string,
  parentCategoryId: string | null,
  page = 1
): Promise<void> {
  if (!/^[a-zA-Z0-9_-]{1,120}$/.test(subcategorySlug)) {
    return;
  }
  const db = getDatabase();
  // Check if we already synced this subcategory page recently
  if (page === 1) {
    const countRow = db
      .prepare("SELECT count(*) as cnt FROM products WHERE subcategory_slug = ? AND is_published = 1")
      .get(subcategorySlug) as { cnt: number };
    if (countRow.cnt >= 12) return;
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 7500);
    const url = `${STARTECH_BASE_URL}/${subcategorySlug}?limit=90&page=${page}`;
    const res = await fetch(url, {
      headers: FETCH_HEADERS,
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!res.ok) return;

    const html = await res.text();
    const { items } = parseStarTechListingHtml(html);
    if (items.length === 0) return;

    const upsert = db.prepare(`
      INSERT INTO products (
        id, name, slug, description, category_id, subcategory_slug, brand,
        price, compare_price, sku, stock, low_stock_threshold,
        image_url, gallery_urls, key_features, source_url, status_text,
        is_featured, is_published
      ) VALUES (
        ?, ?, ?, ?, ?, ?, ?,
        ?, ?, ?, ?, 5,
        ?, ?, ?, ?, ?,
        0, 1
      )
      ON CONFLICT(slug) DO UPDATE SET
        subcategory_slug = excluded.subcategory_slug,
        price = CASE WHEN excluded.price > 0 THEN excluded.price ELSE products.price END,
        compare_price = CASE WHEN excluded.compare_price > 0 THEN excluded.compare_price ELSE products.compare_price END,
        updated_at = datetime('now')
    `);

    const tx = db.transaction((list: ParsedStarTechListItem[]) => {
      for (const item of list) {
        if (item.discountedPrice <= 0) continue;
        const id = item.stId ? `prod_st_${item.stId}` : `prod_st_${item.slug.slice(0, 32)}`;
        const sku = item.stId ? `ST-${item.stId}` : null;
        const desc = item.keyFeatures.join(" • ") || item.name;
        const gallery = JSON.stringify([item.imageUrl, item.thumbUrl].filter(Boolean));
        upsert.run(
          id,
          item.name,
          item.slug,
          desc,
          parentCategoryId,
          subcategorySlug,
          item.brand,
          item.discountedPrice,
          item.originalPrice,
          sku,
          item.inStock ? 25 : 0,
          item.imageUrl,
          gallery,
          JSON.stringify(item.keyFeatures),
          item.sourceUrl,
          item.statusText
        );
      }
    });

    tx(items);
  } catch {
    // Fail gracefully; local SQLite fallback still serves
  }
}
