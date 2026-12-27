import { describe, expect, it } from "vitest";
import { MAX_ORIGINAL_BYTES, QUALITY_STEPS, UPLOAD_MAX_EDGE, UPLOAD_TARGET_BYTES, prepareImageForUpload, scaleToFit } from "@/lib/imageCompression";

describe("image compression before upload", () => {
  it("fits the longest edge to the server's maximum without enlarging", () => {
    expect(scaleToFit(4032, 3024, 2400)).toEqual({ width: 2400, height: 1800 });
    expect(scaleToFit(3024, 4032, 2400)).toEqual({ width: 1800, height: 2400 });
    expect(scaleToFit(1200, 800, 2400)).toEqual({ width: 1200, height: 800 });
  });

  it("stays inside the server's limits", () => {
    expect(UPLOAD_MAX_EDGE).toBe(2400); // lib/data/mediaAssets.ts MAX_DIMENSION
    expect(UPLOAD_TARGET_BYTES).toBeLessThan(2 * 1024 * 1024); // MAX_SOURCE_BYTES
    expect(MAX_ORIGINAL_BYTES).toBe(25 * 1024 * 1024);
    expect([...QUALITY_STEPS]).toEqual([...QUALITY_STEPS].sort((a, b) => b - a));
  });

  it("sends files already under the limit unchanged", async () => {
    const file = new File([new Uint8Array(1024)], "small.jpg", { type: "image/jpeg" });
    const result = await prepareImageForUpload(file);
    expect(result).toEqual({ file, originalSize: 1024, compressed: false });
  });
});
