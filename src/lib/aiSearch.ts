import {
  addDoc,
  collection,
  doc,
  getDoc,
  setDoc,
} from "firebase/firestore";
import { db } from "./firebase";

export interface AiMarketProduct {
  product_name: string;
  company_name: string;
  price: string;
  image_url: string;
  short_description: string;
  source_url: string;
}

export interface CustomPriceOrderInput {
  product_name: string;
  company_name: string;
  listed_price: string;
  offer_price: number;
  image_url: string;
  source_url: string;
  short_description: string;
  customer_name: string;
  customer_phone: string;
  delivery_address: string;
  notes?: string;
  userId?: string | null;
}

const CACHE_TTL_MS = 24 * 60 * 60 * 1000;

function toCacheKey(query: string): string {
  const normalized = query.trim().toLowerCase().replace(/\s+/g, " ");
  const slug = normalized
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 120);
  return slug || "empty_query";
}

export async function runAiMarketSearch(rawQuery: string): Promise<{
  products: AiMarketProduct[];
  cached: boolean;
}> {
  const normalizedQuery = rawQuery.trim().toLowerCase().replace(/\s+/g, " ");
  if (!normalizedQuery || normalizedQuery.length < 2) {
    return { products: [], cached: false };
  }

  const cacheKey = toCacheKey(normalizedQuery);
  const cacheRef = doc(db, "ai_search_cache", cacheKey);

  // 1. Check 24-hour Firestore cache first
  try {
    const snap = await getDoc(cacheRef);
    if (snap.exists()) {
      const data = snap.data() as {
        products?: AiMarketProduct[];
        createdAt?: string | { toMillis?: () => number };
      };
      let createdMs = 0;
      if (typeof data.createdAt === "string") {
        createdMs = Date.parse(data.createdAt) || 0;
      } else if (data.createdAt && typeof data.createdAt.toMillis === "function") {
        createdMs = data.createdAt.toMillis();
      }

      if (
        Array.isArray(data.products) &&
        data.products.length > 0 &&
        Date.now() - createdMs < CACHE_TTL_MS
      ) {
        return { products: data.products, cached: true };
      }
    }
  } catch (err) {
    console.warn("AI cache read skipped:", err);
  }

  // 2. Call secure backend endpoint (/api/ai-search)
  const res = await fetch("/api/ai-search", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query: normalizedQuery }),
  });

  const payload = (await res.json().catch(() => ({}))) as {
    success?: boolean;
    products?: AiMarketProduct[];
    error?: string;
  };

  if (!res.ok || !payload.success) {
    throw new Error(
      payload.error || `AI Search failed (HTTP ${res.status}).`
    );
  }

  const products = Array.isArray(payload.products) ? payload.products : [];

  // 3. Save to Firestore ai_search_cache for 24h reuse
  if (products.length > 0) {
    try {
      await setDoc(cacheRef, {
        query: normalizedQuery,
        products: products.slice(0, 50),
        createdAt: new Date().toISOString(),
      });
    } catch (err) {
      console.warn("AI cache write skipped:", err);
    }
  }

  return { products, cached: false };
}

export async function submitCustomPriceOrder(
  input: CustomPriceOrderInput
): Promise<string> {
  const docRef = await addDoc(collection(db, "custom_price_orders"), {
    product_name: input.product_name.trim(),
    company_name: input.company_name.trim(),
    listed_price: input.listed_price.trim() || "Price Not Listed",
    offer_price: Math.round(Number(input.offer_price)),
    image_url: input.image_url.trim(),
    source_url: input.source_url.trim(),
    short_description: input.short_description.trim(),
    customer_name: input.customer_name.trim(),
    customer_phone: input.customer_phone.trim(),
    delivery_address: input.delivery_address.trim(),
    notes: (input.notes || "").trim(),
    userId: input.userId || null,
    status: "pending",
    createdAt: new Date().toISOString(),
  });
  return docRef.id;
}
