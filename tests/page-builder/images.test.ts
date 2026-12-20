/**
 * PERF-003: page-builder images go through the Next.js image optimizer when
 * its configuration allows the host; other images keep their original URL.
 */
import { describe, expect, it } from "vitest";
import nextConfig from "@/next.config";
import { OPTIMIZABLE_IMAGE_HOSTS, PB_SIZES, pbImageProps } from "@/lib/pageBuilderImage";

const FIREBASE =
  "https://firebasestorage.googleapis.com/v0/b/x.appspot.com/o/media%2F2026%2Fphoto.webp?alt=media&token=abc";

describe("pbImageProps", () => {
  it("matches the hosts allowed in next.config", () => {
    const hosts = (nextConfig.images?.remotePatterns ?? []).map((p) => ("hostname" in p ? p.hostname : ""));
    expect([...OPTIMIZABLE_IMAGE_HOSTS].sort()).toEqual([...hosts].sort());
  });

  it("serves resized copies for allowed hosts", () => {
    const props = pbImageProps(FIREBASE, PB_SIZES.content);
    expect(props.src).toMatch(/^\/_next\/image\?url=https%3A%2F%2Ffirebasestorage/);
    expect(props.srcSet).toContain("w=640");
    expect(props.srcSet).toContain("w=1200");
    expect(props.sizes).toBe(PB_SIZES.content);
  });

  it("serves local images through the optimizer", () => {
    expect(pbImageProps("/images/church.jpg", PB_SIZES.half).src).toMatch(/^\/_next\/image\?url=%2Fimages%2Fchurch\.jpg/);
  });

  it.each([
    ["another host", "https://example.org/a.jpg"],
    ["plain http", "http://firebasestorage.googleapis.com/a.jpg"],
    ["protocol-relative", "//firebasestorage.googleapis.com/a.jpg"],
    ["SVG", "https://firebasestorage.googleapis.com/v0/b/x/o/media%2Ficon.svg?alt=media"],
    ["GIF", "/images/spinner.gif"],
    ["data URI", "data:image/png;base64,AAAA"],
    ["empty", ""],
  ])("keeps the original URL for %s", (_name, src) => {
    expect(pbImageProps(src, PB_SIZES.content)).toEqual({ src });
  });
});
