#!/usr/bin/env node
// Generates the site icons from the church logo (UI-001).
// Usage: node scripts/generate-icons.mjs <logo file or https URL>
// Writes public/favicon.ico (16/32/48), public/icon-192.png, public/icon-512.png
// and public/apple-touch-icon.png (on white: iOS shows transparency as black).
import { writeFileSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";

const source = process.argv[2];
if (!source) {
  console.error("Usage: node scripts/generate-icons.mjs <logo file or https URL>");
  process.exit(1);
}
const input = source.startsWith("https://") ? Buffer.from(await (await fetch(source)).arrayBuffer()) : source;
const out = (name) => path.join(process.cwd(), "public", name);

// Trim the transparent margin so the mark fills small icons, then square it.
const trimmed = await sharp(input).trim().png().toBuffer();
const { width, height } = await sharp(trimmed).metadata();
const side = Math.max(width, height);
const square = await sharp(trimmed)
  .extend({
    top: Math.floor((side - height) / 2),
    bottom: Math.ceil((side - height) / 2),
    left: Math.floor((side - width) / 2),
    right: Math.ceil((side - width) / 2),
    background: { r: 0, g: 0, b: 0, alpha: 0 },
  })
  .png()
  .toBuffer();

const png = (size, opts = {}) => {
  let img = sharp(square).resize(size, size, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } });
  if (opts.padding) {
    const inner = Math.round(size * (1 - 2 * opts.padding));
    img = sharp(square)
      .resize(inner, inner, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .extend({ top: Math.floor((size - inner) / 2), bottom: Math.ceil((size - inner) / 2), left: Math.floor((size - inner) / 2), right: Math.ceil((size - inner) / 2), background: { r: 0, g: 0, b: 0, alpha: 0 } });
  }
  if (opts.background) img = img.flatten({ background: opts.background });
  return img.png({ compressionLevel: 9, palette: true, quality: 90 }).toBuffer();
};

// ICO with PNG frames (supported by every current browser).
function ico(frames) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(frames.length, 4);
  let offset = 6 + 16 * frames.length;
  const entries = frames.map(({ size, data }) => {
    const e = Buffer.alloc(16);
    e.writeUInt8(size >= 256 ? 0 : size, 0);
    e.writeUInt8(size >= 256 ? 0 : size, 1);
    e.writeUInt16LE(1, 4); // colour planes
    e.writeUInt16LE(32, 6); // bits per pixel
    e.writeUInt32LE(data.length, 8);
    e.writeUInt32LE(offset, 12);
    offset += data.length;
    return e;
  });
  return Buffer.concat([header, ...entries, ...frames.map((f) => f.data)]);
}

const frames = [];
for (const size of [16, 32, 48]) frames.push({ size, data: await png(size) });
writeFileSync(out("favicon.ico"), ico(frames));
writeFileSync(out("icon-192.png"), await png(192));
writeFileSync(out("icon-512.png"), await png(512));
writeFileSync(out("apple-touch-icon.png"), await png(180, { padding: 0.08, background: "#ffffff" }));
console.log("Wrote favicon.ico, icon-192.png, icon-512.png, apple-touch-icon.png");
