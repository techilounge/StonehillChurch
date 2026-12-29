// @vitest-environment jsdom
/**
 * A11Y-001: the desktop header menu exposes its submenus as a disclosure
 * (link + toggle button), so screen readers know a submenu exists and
 * whether it is open, and closed submenus stay out of the tab order.
 * Keyboard behaviour (arrows, Escape, Home/End) is checked in the browser.
 */
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  usePathname: () => "/our-beliefs",
  useParams: () => ({ lang: "en" }),
  useRouter: () => ({ push: () => {} }),
  useSearchParams: () => new URLSearchParams(),
}));

const { DesktopNav } = await import("@/components/layout/DesktopNav");

const items = [
  { href: "/", label: "Home" },
  {
    href: "/about",
    label: "About",
    subItems: [
      { href: "/our-beliefs", label: "Our Beliefs" },
      { href: "/our-leaders", label: "Our Leaders" },
    ],
  },
  { href: "/events", label: "Events" },
];

const html = renderToStaticMarkup(<DesktopNav items={items} />);
const doc = new DOMParser().parseFromString(html, "text/html");

describe("DesktopNav accessibility markup", () => {
  it("is a labelled navigation landmark with a list of links", () => {
    const nav = doc.querySelector("nav");
    expect(nav?.getAttribute("aria-label")).toBe("Main");
    expect(nav?.querySelectorAll(":scope > ul > li")).toHaveLength(3);
  });

  it("keeps About as a link to its own page", () => {
    const about = [...doc.querySelectorAll("a")].find((a) => a.textContent === "About");
    expect(about?.getAttribute("href")).toBe("/about");
  });

  it("adds a collapsed toggle button that controls the submenu", () => {
    const buttons = doc.querySelectorAll("button");
    expect(buttons).toHaveLength(1);
    const button = buttons[0];
    expect(button.getAttribute("type")).toBe("button");
    expect(button.getAttribute("aria-expanded")).toBe("false");
    expect(button.getAttribute("aria-label")).toBe("About pages");
    const menu = doc.getElementById(button.getAttribute("aria-controls") ?? "");
    expect(menu?.tagName).toBe("UL");
    expect([...menu!.querySelectorAll("a")].map((a) => a.textContent)).toEqual(["Our Beliefs", "Our Leaders"]);
  });

  it("hides a closed submenu from the tab order (visibility: hidden) but still opens on hover", () => {
    const panel = doc.getElementById(doc.querySelector("button")!.getAttribute("aria-controls")!)!.parentElement!;
    const classes = panel.className.split(/\s+/);
    expect(classes).toContain("invisible");
    expect(classes).toContain("group-hover:visible");
    expect(classes.some((c) => c.startsWith("focus-within"))).toBe(false);
    // A transitioned `visibility` is still hidden on the first frame, so
    // moving focus into a just-opened submenu would silently fail.
    expect(classes).not.toContain("transition-all");
  });

  it("marks the current page and its parent", () => {
    const current = doc.querySelector('[aria-current="page"]');
    expect(current?.textContent).toBe("Our Beliefs");
    const about = [...doc.querySelectorAll("a")].find((a) => a.textContent === "About");
    expect(about?.className).toContain("font-bold");
  });

  it("does not render a toggle for items without sub-pages", () => {
    const events = [...doc.querySelectorAll("li")].find((li) => li.textContent === "Events");
    expect(events?.querySelector("button")).toBeNull();
  });
});
