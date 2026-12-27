/**
 * Browser-side image shrinking before upload.
 *
 * The server accepts sources up to 2 MB (see lib/data/mediaAssets.ts) and then
 * resizes to 2400px and converts to WebP. Phone photos are often 3–8 MB, so
 * larger files are resized and re-encoded here first. Files already under the
 * limit are sent unchanged; the server compresses them anyway.
 */

/** The server's upload limit, minus headroom for form encoding. */
export const UPLOAD_TARGET_BYTES = Math.floor(1.9 * 1024 * 1024);
/** Matches the server's MAX_DIMENSION, so nothing is resized twice. */
export const UPLOAD_MAX_EDGE = 2400;
/** Largest original the browser will try to shrink. */
export const MAX_ORIGINAL_BYTES = 25 * 1024 * 1024;

export type ImageCompressionOptions = {
  maxEdge?: number;
  targetBytes?: number;
};

export type PreparedImage = {
  file: File;
  originalSize: number;
  compressed: boolean;
};

/** Scales width and height so the longest edge is at most `maxEdge`. Never enlarges. */
export function scaleToFit(width: number, height: number, maxEdge: number): { width: number; height: number } {
  const longest = Math.max(width, height);
  if (longest <= maxEdge) return { width, height };
  const ratio = maxEdge / longest;
  return { width: Math.max(1, Math.round(width * ratio)), height: Math.max(1, Math.round(height * ratio)) };
}

/** Encoder qualities to try, best first. */
export const QUALITY_STEPS = [0.86, 0.78, 0.7, 0.62, 0.54] as const;

function renamed(name: string, type: string): string {
  const base = name.replace(/\.[^.]+$/, "") || "image";
  return `${base}.${type === "image/webp" ? "webp" : "jpg"}`;
}

async function encode(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
}

/**
 * Returns a file small enough to upload. Large images are drawn at no more
 * than `maxEdge` pixels (respecting the photo's orientation) and encoded as
 * WebP, or JPEG where the browser cannot encode WebP, lowering quality and
 * then size until the file fits.
 */
export async function prepareImageForUpload(file: File, options: ImageCompressionOptions = {}): Promise<PreparedImage> {
  const maxEdge = options.maxEdge ?? UPLOAD_MAX_EDGE;
  const targetBytes = options.targetBytes ?? UPLOAD_TARGET_BYTES;
  if (file.size <= targetBytes) return { file, originalSize: file.size, compressed: false };

  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  try {
    let { width, height } = scaleToFit(bitmap.width, bitmap.height, maxEdge);
    for (let attempt = 0; attempt < 4; attempt++) {
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) break;
      ctx.imageSmoothingQuality = "high";

      // Safari cannot encode WebP and returns PNG instead; use JPEG there.
      const probe = await encode(canvas, "image/webp", 0.8);
      const type = probe?.type === "image/webp" ? "image/webp" : "image/jpeg";
      if (type === "image/jpeg") {
        ctx.fillStyle = "#ffffff"; // JPEG has no transparency
        ctx.fillRect(0, 0, width, height);
      }
      ctx.drawImage(bitmap, 0, 0, width, height);

      for (const quality of QUALITY_STEPS) {
        const blob = await encode(canvas, type, quality);
        if (blob && blob.size <= targetBytes) {
          return { file: new File([blob], renamed(file.name, type), { type }), originalSize: file.size, compressed: true };
        }
      }
      ({ width, height } = scaleToFit(width, height, Math.round(Math.max(width, height) * 0.8)));
    }
  } finally {
    bitmap.close();
  }
  throw new Error("This image could not be made small enough to upload. Try a smaller photo.");
}
