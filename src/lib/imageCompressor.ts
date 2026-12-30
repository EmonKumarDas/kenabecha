export interface CompressedImageResult {
  dataUrl: string;
  originalBytes: number;
  compressedBytes: number;
  width: number;
  height: number;
}

function estimateDataUrlBytes(dataUrl: string): number {
  const base64 = dataUrl.split(",")[1] || "";
  return Math.round((base64.length * 3) / 4);
}

/**
 * Automatically resizes and compresses an uploaded product image to WebP
 * (<= 45 KB) using HTML5 Canvas so it fits cleanly inside Firebase free tier.
 */
export async function compressProductImage(
  file: File,
  maxBytes = 45 * 1024
): Promise<CompressedImageResult> {
  const objectUrl = URL.createObjectURL(file);

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Failed to decode image file."));
      el.src = objectUrl;
    });

    const dimensionSteps = [600, 480, 380];
    const qualitySteps = [0.76, 0.64, 0.52, 0.4];

    let bestDataUrl = "";
    let bestWidth = img.naturalWidth || 600;
    let bestHeight = img.naturalHeight || 600;

    for (const maxDim of dimensionSteps) {
      const scale = Math.min(
        1,
        maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1)
      );
      const targetW = Math.max(1, Math.round((img.naturalWidth || maxDim) * scale));
      const targetH = Math.max(1, Math.round((img.naturalHeight || maxDim) * scale));

      const canvas = document.createElement("canvas");
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas 2D context unavailable.");

      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, targetW, targetH);
      ctx.drawImage(img, 0, 0, targetW, targetH);

      for (const q of qualitySteps) {
        const webpUrl = canvas.toDataURL("image/webp", q);
        bestDataUrl = webpUrl;
        bestWidth = targetW;
        bestHeight = targetH;
        if (estimateDataUrlBytes(webpUrl) <= maxBytes) {
          return {
            dataUrl: webpUrl,
            originalBytes: file.size,
            compressedBytes: estimateDataUrlBytes(webpUrl),
            width: targetW,
            height: targetH,
          };
        }
      }
    }

    return {
      dataUrl: bestDataUrl,
      originalBytes: file.size,
      compressedBytes: estimateDataUrlBytes(bestDataUrl),
      width: bestWidth,
      height: bestHeight,
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
