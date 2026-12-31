interface Env {
  SERPER_API_KEY?: string;
  GEMINI_API_KEY?: string;
}

interface AiProductResult {
  product_name: string;
  company_name: string;
  price: string;
  image_url: string;
  short_description: string;
  source_url: string;
}

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

async function fetchSerper(
  endpoint: "search" | "shopping",
  q: string,
  page: number,
  apiKey: string,
  gl = "bd"
): Promise<Record<string, unknown>> {
  const res = await fetch(`https://google.serper.dev/${endpoint}`, {
    method: "POST",
    headers: {
      "X-API-KEY": apiKey,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      q,
      gl,
      hl: "en",
      num: 10,
      page,
    }),
  });
  if (!res.ok) {
    return {};
  }
  return (await res.json()) as Record<string, unknown>;
}

export const onRequestOptions = async (): Promise<Response> => {
  return new Response(null, { status: 204, headers: CORS_HEADERS });
};

export const onRequestPost = async (context: {
  request: Request;
  env: Env;
}): Promise<Response> => {
  try {
    const serperKey = context.env.SERPER_API_KEY?.trim();
    const geminiKey = context.env.GEMINI_API_KEY?.trim();

    if (!serperKey || !geminiKey) {
      return new Response(
        JSON.stringify({
          success: false,
          error:
            "Missing SERPER_API_KEY or GEMINI_API_KEY in server environment variables.",
        }),
        {
          status: 500,
          headers: { "Content-Type": "application/json", ...CORS_HEADERS },
        }
      );
    }

    const body = (await context.request.json().catch(() => ({}))) as {
      query?: string;
    };
    const rawQuery = typeof body.query === "string" ? body.query.trim() : "";

    if (!rawQuery || rawQuery.length < 2 || rawQuery.length > 200) {
      return new Response(
        JSON.stringify({
          success: false,
          error: "Please provide a valid search query (2 to 200 characters).",
        }),
        {
          status: 400,
          headers: { "Content-Type": "application/json", ...CORS_HEADERS },
        }
      );
    }

    // Fetch Serper /search (BD) and /shopping (US for thumbnails & global prices) for page 1 & 2 in parallel
    const [shop1, shop2, web1, web2] = await Promise.all([
      fetchSerper("shopping", rawQuery, 1, serperKey, "us"),
      fetchSerper("shopping", rawQuery, 2, serperKey, "us"),
      fetchSerper("search", `${rawQuery} price in Bangladesh`, 1, serperKey, "bd"),
      fetchSerper("search", `${rawQuery} buy online`, 2, serperKey, "bd"),
    ]);

    const compactRaw = {
      shopping: [
        ...((Array.isArray(shop1.shopping) ? shop1.shopping : []) as unknown[]),
        ...((Array.isArray(shop2.shopping) ? shop2.shopping : []) as unknown[]),
      ].slice(0, 24),
      organic: [
        ...((Array.isArray(web1.organic) ? web1.organic : []) as unknown[]),
        ...((Array.isArray(web2.organic) ? web2.organic : []) as unknown[]),
      ].slice(0, 16),
    };

    const prompt = `You are a product data extractor for an e-commerce shopping aggregator in Bangladesh.
Extract clean, deduplicated product listings from the raw Google Search & Shopping JSON below for the user query: "${rawQuery}".

Rules:
- Deduplicate identical products from the same store/URL.
- Return at most 18 high-relevance products.
- For "price", keep the exact formatted price string if found (e.g., "৳3,500" or "$49.99"), otherwise "Price Not Listed".
- For "company_name", extract the store/merchant/website name (e.g. "Star Tech", "Ryans", "Daraz", "Amazon", "Pickaboo", or domain name).
- For "image_url", use the product thumbnail/image URL if present, otherwise "".
- For "short_description", write a concise 1-sentence summary (max 140 chars).
- For "source_url", use the exact product link.

Raw Results:
${JSON.stringify(compactRaw)}`;

    const geminiRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${encodeURIComponent(
        geminiKey
      )}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.1,
            responseMimeType: "application/json",
            responseSchema: {
              type: "OBJECT",
              properties: {
                products: {
                  type: "ARRAY",
                  items: {
                    type: "OBJECT",
                    properties: {
                      product_name: { type: "STRING" },
                      company_name: { type: "STRING" },
                      price: { type: "STRING" },
                      image_url: { type: "STRING" },
                      short_description: { type: "STRING" },
                      source_url: { type: "STRING" },
                    },
                    required: [
                      "product_name",
                      "company_name",
                      "price",
                      "image_url",
                      "short_description",
                      "source_url",
                    ],
                  },
                },
              },
              required: ["products"],
            },
          },
        }),
      }
    );

    if (!geminiRes.ok) {
      const errText = await geminiRes.text().catch(() => "");
      return new Response(
        JSON.stringify({
          success: false,
          error: `Gemini API error (${geminiRes.status}): ${errText.slice(0, 200)}`,
        }),
        {
          status: 502,
          headers: { "Content-Type": "application/json", ...CORS_HEADERS },
        }
      );
    }

    const geminiData = (await geminiRes.json()) as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string }> };
      }>;
    };

    const jsonText =
      geminiData.candidates?.[0]?.content?.parts?.[0]?.text || '{"products":[]}';
    const parsed = JSON.parse(jsonText) as { products?: AiProductResult[] };
    const products = Array.isArray(parsed.products) ? parsed.products : [];

    return new Response(JSON.stringify({ success: true, products }), {
      status: 200,
      headers: { "Content-Type": "application/json", ...CORS_HEADERS },
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "AI Search failed";
    return new Response(JSON.stringify({ success: false, error: msg }), {
      status: 500,
      headers: { "Content-Type": "application/json", ...CORS_HEADERS },
    });
  }
};
