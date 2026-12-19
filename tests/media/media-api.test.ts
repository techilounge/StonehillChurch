/**
 * Media library and popup-video uploads: the real routes, data layer and sharp
 * pipeline against in-memory Firebase fakes. Images are generated per test.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import sharp from "sharp";
import { requirePermission } from "@/lib/auth";
import { pageBuilderDocumentSchema } from "@/lib/validators";
import { fakeDb, fakeStorage, resetFakes } from "../helpers/fakeFirebase";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/firebaseAdmin", async () => (await import("../helpers/fakeFirebase")).firebaseAdminMock());

let role: string | null = "EDITOR";
// Real permission matrix, caller identity supplied by the test.
vi.mock("@/lib/api/adminSession", () => ({
  requireAdminSessionForRequest: async (_request: unknown, permission: string) => {
    const actor = role ? { uid: "actor-1", email: "actor@example.com", role, approved: true } : null;
    const result = requirePermission(actor as never, permission as never);
    return result.ok ? result : { ...result, status: result.reason === "UNAUTHENTICATED" ? 401 : 403, message: "denied" };
  },
}));

const mediaRoute = await import("@/app/api/admin/media/route");
const videoRoute = await import("@/app/api/admin/media/video/route");
const usageRoute = await import("@/app/api/admin/media/usage/route");

const URL_BASE = "https://church.example/api/admin/media";
const ALT = "Choir singing on Sabbath morning";
const MB = 1024 * 1024;

type Format = "png" | "jpeg" | "webp";
async function image(format: Format = "png", width = 40, height = 20) {
  return sharp({ create: { width, height, channels: 3, background: "#1e3f66" } }).toFormat(format).toBuffer();
}

function file(data: Buffer | string, name = "Photo.png", type = "image/png") {
  return new File([typeof data === "string" ? data : new Uint8Array(data)], name, { type });
}

async function result(response: Response) {
  return { status: response.status, body: await response.json() };
}

async function upload(fields: { file?: File | string; altText?: string | null }, route = mediaRoute, url = URL_BASE) {
  const form = new FormData();
  if (fields.file !== undefined) form.set("file", fields.file);
  if (fields.altText !== null) form.set("altText", fields.altText ?? ALT);
  return result(await route.POST(new NextRequest(url, { method: "POST", body: form })));
}

const uploadVideo = (value: File | string) => upload({ file: value }, videoRoute as never, `${URL_BASE}/video`);

const jsonRequest = (url: string, method: string, body: unknown) =>
  new NextRequest(url, { method, body: typeof body === "string" ? body : JSON.stringify(body) });

const remove = async (body: unknown) => result(await mediaRoute.DELETE(jsonRequest(URL_BASE, "DELETE", body)));
const usage = async (body: unknown) => result(await usageRoute.POST(jsonRequest(`${URL_BASE}/usage`, "POST", body)));
const list = async (query = "") => result(await mediaRoute.GET(new NextRequest(`${URL_BASE}${query}`)));

const assets = () => [...fakeDb.col("mediaAssets").values()];
const mp4 = (size = 64) => {
  const data = Buffer.alloc(size);
  data.write("ftypisom", 4, "ascii");
  return data;
};

beforeEach(() => {
  resetFakes();
  role = "EDITOR";
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("permissions", () => {
  it.each([
    [null, 401, 401, 401],
    ["VIEWER", 200, 403, 403],
    ["EDITOR", 200, 200, 403],
    ["ADMIN", 200, 200, 200],
    ["SUPER_ADMIN", 200, 200, 200],
  ])("%s: list %i, upload %i, delete %i", async (actor, canList, canUpload, canDelete) => {
    role = actor;
    fakeDb.seed("mediaAssets", "existing", { url: "https://x.example/a", storagePath: "media/a" });
    expect((await list()).status).toBe(canList);
    expect((await usage({ ids: ["existing"] })).status).toBe(canList);
    expect((await upload({ file: file(await image()) })).status).toBe(canUpload);
    expect((await uploadVideo(file(mp4(), "a.mp4", "video/mp4"))).status).toBe(canUpload);
    expect((await remove({ ids: ["existing"] })).status).toBe(canDelete);
    expect(fakeDb.get("mediaAssets", "existing") === undefined).toBe(canDelete === 200);
    if (canUpload !== 200) expect(fakeStorage.objects.size).toBe(0);
  });
});

describe("image upload", () => {
  it.each<[Format, string]>([
    ["png", "image/png"],
    ["jpeg", "image/jpeg"],
    ["jpeg", "image/jpg"],
    ["webp", "image/webp"],
  ])("stores a %s declared as %s as WebP", async (format, type) => {
    const { status, body } = await upload({ file: file(await image(format), "x", type) });
    expect(status).toBe(200);
    expect(body.data.asset).toMatchObject({ contentType: "image/webp", width: 40, height: 20, uploadedBy: "actor-1" });
    const [[path, stored]] = [...fakeStorage.objects];
    expect(body.data.asset.storagePath).toBe(path);
    expect((await sharp(stored.data).metadata()).format).toBe("webp");
    expect(assets()).toHaveLength(1);
  });

  it("shrinks to 2400px on the long side and never enlarges", async () => {
    const big = await upload({ file: file(await image("png", 4800, 1200)) });
    expect(big.body.data.asset).toMatchObject({ width: 2400, height: 600 });
    const small = await upload({ file: file(await image("png", 10, 10)) });
    expect(small.body.data.asset).toMatchObject({ width: 10, height: 10 });
  });

  it("keeps a hostile file name out of the storage path", async () => {
    await upload({ file: file(await image(), "../../etc/Pass wd<script>.png") });
    const [path] = [...fakeStorage.objects.keys()];
    expect(path).toMatch(/^media\/actor-1\/\d{4}\/\d{2}\/\d+-[0-9a-f-]{36}-[a-z0-9-]+\.webp$/);
  });

  it("produces a URL the page builder accepts as a background, even with a long file name", async () => {
    const { body } = await upload({ file: file(await image(), `${"a".repeat(200)}.png`) });
    // Real uids and bucket names are longer than the fakes used here.
    const url = body.data.asset.url.replace("actor-1", "u".repeat(28)).replace("test-bucket", "b".repeat(45));
    expect(url.length).toBeGreaterThan(300);
    const doc = { version: "1.0", sections: [{ id: "s", type: "section", style: { backgroundImage: url } }] };
    expect(pageBuilderDocumentSchema.safeParse(doc).success).toBe(true);
  });

  it("normalizes alt text whitespace", async () => {
    const { body } = await upload({ file: file(await image()), altText: "  Choir \n singing  " });
    expect(body.data.asset.altText).toBe("Choir singing");
  });

  it.each([
    ["missing", null],
    ["blank", "   "],
    ["under 8 characters", "choir"],
    ["over 200 characters", "a".repeat(201)],
  ])("rejects alt text that is %s", async (_label, altText) => {
    expect((await upload({ file: file(await image()), altText })).status).toBe(400);
    expect(fakeStorage.objects.size).toBe(0);
  });

  it.each<[string, () => File | string | undefined, number]>([
    ["a missing file", () => undefined, 400],
    ["text in the file field", () => "not a file", 400],
    ["an empty file", () => file(""), 400],
    ["a file over 2 MB", () => file(Buffer.alloc(2 * MB + 1)), 413],
    ["an SVG", () => file("<svg/>", "a.svg", "image/svg+xml"), 415],
    ["a GIF", () => file("GIF89a", "a.gif", "image/gif"), 415],
    ["HTML renamed to .png", () => file("<script>alert(1)</script>"), 400],
    ["a PNG header with junk after it", () => file(Buffer.concat([Buffer.from("89504e470d0a1a0a", "hex"), Buffer.alloc(50)])), 400],
  ])("rejects %s", async (_label, make, expected) => {
    const { status, body } = await upload({ file: make() });
    expect(status).toBe(expected);
    expect(body.ok).toBe(false);
    expect(fakeStorage.objects.size).toBe(0);
    expect(assets()).toHaveLength(0);
  });

  it("rejects an image whose contents do not match its declared type", async () => {
    expect((await upload({ file: file(await image("jpeg"), "a.png", "image/png") })).status).toBe(400);
  });

  it("returns 400 for a body that is not form data", async () => {
    expect((await result(await mediaRoute.POST(jsonRequest(URL_BASE, "POST", "{}")))).status).toBe(400);
  });

  it("removes the stored image when the library record cannot be saved", async () => {
    fakeDb.failWrites.add("mediaAssets");
    expect((await upload({ file: file(await image()) })).status).toBe(500);
    expect(fakeStorage.objects.size).toBe(0);
  });

  it("does not expose internal error text", async () => {
    fakeStorage.failSave = true;
    const failed = await upload({ file: file(await image()) });
    expect(failed.status).toBe(500);
    expect(JSON.stringify(failed.body)).not.toContain("secret-internal-detail");

    vi.spyOn(fakeStorage, "bucket").mockImplementationOnce(() => {
      throw new Error("Missing Firebase Admin environment variables.");
    });
    const unexpected = await upload({ file: file(await image()) });
    expect(unexpected.status).toBe(500);
    expect(unexpected.body.error.message).toBe("Failed to upload media asset.");
  });
});

describe("popup video upload", () => {
  it("stores a valid MP4", async () => {
    const { status, body } = await uploadVideo(file(mp4(), "Promo Clip.mp4", "video/mp4"));
    expect(status).toBe(200);
    expect(body.data.storagePath).toMatch(/^media\/videos\/actor-1\/.*-promo-clip\.mp4$/);
    expect(fakeStorage.objects.has(body.data.storagePath)).toBe(true);
  });

  it.each<[string, () => File | string, number]>([
    ["text in the file field", () => "nope", 400],
    ["an empty file", () => file("", "a.mp4", "video/mp4"), 400],
    ["another video type", () => file(mp4(), "a.webm", "video/webm"), 415],
    ["contents that are not MP4", () => file(Buffer.alloc(64), "a.mp4", "video/mp4"), 400],
    ["a file over 25 MB", () => file(mp4(25 * MB + 1), "a.mp4", "video/mp4"), 413],
  ])("rejects %s", async (_label, make, expected) => {
    expect((await uploadVideo(make())).status).toBe(expected);
    expect(fakeStorage.objects.size).toBe(0);
  });
});

describe("library listing", () => {
  it.each([
    ["", 50],
    ["?limit=5", 5],
    ["?limit=0", 1],
    ["?limit=9999", 100],
    ["?limit=abc", 50],
  ])("%s returns at most %i", async (query, expected) => {
    for (let i = 0; i < 120; i++) fakeDb.seed("mediaAssets", `a${i}`, { url: `u${i}` });
    const { status, body } = await list(query);
    expect(status).toBe(200);
    expect(body.data.assets).toHaveLength(expected);
  });
});

describe("delete", () => {
  beforeEach(() => {
    role = "ADMIN";
    for (const id of ["a", "b"]) {
      fakeDb.seed("mediaAssets", id, { storagePath: `media/${id}.webp` });
      fakeStorage.objects.set(`media/${id}.webp`, { data: Buffer.from(id), options: {} });
    }
  });

  it("removes file and record, ignores duplicates and reports unknown ids", async () => {
    const { body } = await remove({ ids: ["a", "a", "ghost"] });
    expect(body.data).toEqual({ deletedCount: 1, failed: [{ id: "ghost", reason: "Asset not found." }] });
    expect([...fakeStorage.objects.keys()]).toEqual(["media/b.webp"]);
    expect(assets()).toHaveLength(1);
  });

  it("keeps the record when the file cannot be deleted, so it can be retried", async () => {
    fakeStorage.failDelete = true;
    expect((await remove({ ids: ["a"] })).body.data.deletedCount).toBe(0);
    expect(fakeDb.get("mediaAssets", "a")).toBeDefined();
  });

  it.each([
    ["invalid JSON", "{"],
    ["no ids", {}],
    ["an empty list", { ids: [] }],
    ["only non-string ids", { ids: [1, null, ""] }],
    ["more than 100 ids", { ids: Array.from({ length: 101 }, (_, i) => `x${i}`) }],
  ])("rejects %s for delete and usage", async (_label, body) => {
    expect((await remove(body)).status).toBe(400);
    expect((await usage(body)).status).toBe(400);
  });
});

describe("usage check", () => {
  const url = "https://firebasestorage.googleapis.com/v0/b/b/o/media%2Fu%2F1-choir.webp?alt=media&token=t1";

  beforeEach(() => {
    fakeDb.seed("mediaAssets", "a", { url });
    fakeDb.seed("mediaAssets", "unused", { url: url.replace("choir", "other") });
  });

  it("finds direct, nested and HTML-escaped references", async () => {
    fakeDb.seed("leaders", "l1", { name: "Elder Smith", imageUrl: url });
    fakeDb.seed("pages", "p1", { title: "About", builderData: { sections: [{ style: { backgroundImage: url } }] } });
    fakeDb.seed("pages", "p2", { title: "History", content: `<img src="${url.replace("&", "&amp;")}">` });
    const { body } = await usage({ ids: ["a", "unused"] });
    expect(body.data.usages.a.map((u: { label: string }) => u.label).sort()).toEqual(["About", "Elder Smith", "History"]);
    expect(body.data.usages.unused).toEqual([]);
  });

  it.each(["pages", "mediaAssets"])("fails rather than reporting 'unused' when %s cannot be read", async (collection) => {
    fakeDb.failReads.add(collection);
    expect((await usage({ ids: ["a"] })).status).toBe(500);
  });
});
