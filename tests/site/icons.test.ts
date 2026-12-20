/**
 * UI-001: the site icons come from the church logo; a favicon set in Settings
 * still wins but is served small.
 */
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { siteIcons } from "@/lib/siteIcons";
import manifest from "@/app/manifest";

const pub = (f: string) => path.join(process.cwd(), "public", f);

describe("site icons", () => {
  it("ships a real ICO and PNG icons", () => {
    const ico = readFileSync(pub("favicon.ico"));
    expect(ico.readUInt16LE(2)).toBe(1); // ICO type, not an SVG with an .ico name
    expect(ico.readUInt16LE(4)).toBe(3);
    for (const f of ["icon-192.png", "icon-512.png", "apple-touch-icon.png"]) {
      expect(readFileSync(pub(f)).subarray(1, 4).toString()).toBe("PNG");
    }
  });

  it("uses the bundled icons when no favicon is set", () => {
    const icons = siteIcons(undefined) as { icon: { url: string }[]; apple: string };
    expect(icons.icon.map((i) => i.url)).toEqual(["/favicon.ico", "/icon-192.png"]);
    expect(icons.apple).toBe("/apple-touch-icon.png");
    expect(siteIcons("  ")).toEqual(siteIcons(undefined));
  });

  it("serves a large uploaded favicon through the optimizer", () => {
    const url = "https://firebasestorage.googleapis.com/v0/b/x/o/media%2Flogo.webp?alt=media&token=t";
    const icons = siteIcons(url) as { icon: { url: string }[] };
    expect(icons.icon[0].url).toBe(`/_next/image?url=${encodeURIComponent(url)}&w=64&q=75`);
    expect(icons.icon[1].url).toContain("&w=256&");
  });

  it.each([
    "https://example.org/favicon.png",
    "https://firebasestorage.googleapis.com/v0/b/x/o/media%2Ficon.svg?alt=media",
    "/custom.ico",
  ])("uses %s as given", (url) => {
    expect((siteIcons(url) as { icon: { url: string }[] }).icon[0].url).toBe(url);
  });

  it("the manifest points at icons that exist", () => {
    for (const icon of manifest().icons ?? []) expect(existsSync(pub(icon.src.slice(1)))).toBe(true);
  });
});
