// @vitest-environment jsdom
/**
 * CMS-008: submenu items in the main menu can link to another website and
 * open in a new tab. Covers the menu-editing helpers, the saved-menu schema
 * and the public header markup.
 */
import { act } from "react";
import { createRoot } from "react-dom/client";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import {
  addMenuItem,
  canIndentMenuItem,
  indentMenuItem,
  isAllowedMenuUrl,
  outdentMenuItem,
  removeMenuItem,
  updateMenuItem,
} from "@/lib/menuTree";
import { menuDocumentSchema } from "@/lib/validators";
import type { MenuItem } from "@/types/menus";

vi.mock("next/navigation", () => ({
  usePathname: () => "/",
  useParams: () => ({ lang: "en" }),
  useRouter: () => ({ push: () => {} }),
  useSearchParams: () => new URLSearchParams(),
}));

const { DesktopNav } = await import("@/components/layout/DesktopNav");
const { MobileNav } = await import("@/components/layout/MobileNav");

const item = (id: string, children: MenuItem[] = [], extra: Partial<MenuItem> = {}): MenuItem => ({
  id,
  label: id.toUpperCase(),
  url: `/${id}`,
  openInNewTab: false,
  children,
  ...extra,
});

const external: MenuItem = {
  id: "giving",
  label: "Online Giving",
  url: "https://www.adventistgiving.org/donate/ANKPKO",
  openInNewTab: true,
  children: [],
};

describe("menu tree helpers", () => {
  const menu = [item("a"), item("b", [item("b1")]), item("c")];

  it("adds a submenu item under the chosen parent without touching the input", () => {
    const next = addMenuItem(menu, external, "b");
    expect(next[1].children.map((c) => c.id)).toEqual(["b1", "giving"]);
    expect(menu[1].children).toHaveLength(1);
  });

  it("adds a top-level item when no parent is given", () => {
    expect(addMenuItem(menu, external).map((i) => i.id)).toEqual(["a", "b", "c", "giving"]);
  });

  it("updates a submenu item in place", () => {
    const withLink = addMenuItem(menu, external, "a");
    const next = updateMenuItem(withLink, { ...external, label: "Give Online" });
    expect(next[0].children[0]).toMatchObject({ label: "Give Online", openInNewTab: true });
  });

  it("removes a submenu item", () => {
    expect(removeMenuItem(menu, "b1")[1].children).toEqual([]);
  });

  it("does not nest an item that has its own submenu (which would drop it)", () => {
    expect(canIndentMenuItem(menu, "b")).toBe(false);
    expect(indentMenuItem(menu, "b")).toBe(menu);
    expect(canIndentMenuItem(menu, "a")).toBe(false);
  });

  it("nests and un-nests without mutating", () => {
    const nested = indentMenuItem(menu, "c");
    expect(nested.map((i) => i.id)).toEqual(["a", "b"]);
    expect(nested[1].children.map((c) => c.id)).toEqual(["b1", "c"]);
    const back = outdentMenuItem(nested, "c");
    expect(back.map((i) => i.id)).toEqual(["a", "b", "c"]);
    expect(menu[1].children).toHaveLength(1);
  });
});

describe("menu link rules", () => {
  it.each(["/give", "#", "https://example.org/x", "http://example.org", "mailto:a@b.org", "tel:+15125550100"])(
    "allows %s",
    (url) => expect(isAllowedMenuUrl(url)).toBe(true),
  );

  it.each(["javascript:alert(1)", "//evil.example", "example.org", "data:text/html,hi", "https://"])(
    "rejects %s",
    (url) => expect(isAllowedMenuUrl(url)).toBe(false),
  );

  it("the saved menu accepts an external submenu item and rejects unsafe links", () => {
    const ok = menuDocumentSchema.safeParse({ location: "header", items: [item("a", [external])] });
    expect(ok.success).toBe(true);
    const bad = menuDocumentSchema.safeParse({
      location: "header",
      items: [item("a", [{ ...external, url: "javascript:alert(1)" }])],
    });
    expect(bad.success).toBe(false);
  });
});

describe("public header", () => {
  const navItems = [
    {
      href: "/resources",
      label: "Resources",
      subItems: [
        { href: "/church-bulletin", label: "Church Bulletin" },
        { href: external.url, label: external.label, openInNewTab: true },
      ],
    },
  ];

  it("desktop dropdown opens the external item in a new tab and says so", () => {
    const doc = new DOMParser().parseFromString(renderToStaticMarkup(<DesktopNav items={navItems} />), "text/html");
    const link = [...doc.querySelectorAll("a")].find((a) => a.getAttribute("href") === external.url);
    expect(link?.getAttribute("target")).toBe("_blank");
    expect(link?.getAttribute("rel")).toBe("noopener noreferrer");
    expect(link?.textContent).toBe("Online Giving (opens in a new tab)");
    const internal = [...doc.querySelectorAll("a")].find((a) => a.getAttribute("href") === "/church-bulletin");
    expect(internal?.getAttribute("target")).toBeNull();
  });

  it("mobile menu does the same once opened", async () => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    const host = document.createElement("div");
    document.body.appendChild(host);
    const root = createRoot(host);
    await act(async () => root.render(<MobileNav items={navItems} />));
    await act(async () => host.querySelector("button")?.click());
    // The drawer is rendered into <body> (portal).
    const link = [...document.querySelectorAll("a")].find((a) => a.getAttribute("href") === external.url);
    expect(link?.getAttribute("target")).toBe("_blank");
    expect(link?.getAttribute("rel")).toBe("noopener noreferrer");
    expect(link?.textContent).toBe("Online Giving (opens in a new tab)");
    act(() => root.unmount());
    host.remove();
  });
});
