// @vitest-environment jsdom
/**
 * UI-002: admin lists tell "nothing here yet" apart from "your search matched
 * nothing", and offer the next step (create, if allowed; or clear the search).
 */
import React, { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@/app/admin/cms/actions", () => ({
  archiveDocumentAction: vi.fn(),
  deleteDocumentAction: vi.fn(),
  publishDocumentAction: vi.fn(),
  unpublishDocumentAction: vi.fn(),
  reorderDocumentsAction: vi.fn(),
  updateDocumentAction: vi.fn(),
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn(), prefetch: vi.fn() }),
  usePathname: () => "/admin/sermons",
}));

import { CmsModuleList } from "@/components/admin/cms/CmsModuleList";
import { CMS_CONFIG } from "@/components/admin/cms/CmsConfig";
import type { CmsDocument } from "@/lib/data/adminCms";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root | null = null;
let host: HTMLDivElement;
afterEach(() => {
  act(() => root?.unmount());
  host?.remove();
  root = null;
});

function render(ui: React.ReactElement) {
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
  act(() => root!.render(ui));
  return host;
}

const perms = { canEdit: true, canPublish: true, canDelete: true };
const sermon = (id: string, title: string) =>
  ({ id, title, slug: id, status: "published", updatedAt: "2026-12-01T12:00:00.000Z" }) as unknown as CmsDocument;

function type(input: HTMLInputElement, value: string) {
  act(() => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input, value);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
}

describe("CmsModuleList empty states", () => {
  it("every module explains where its items appear", () => {
    for (const config of Object.values(CMS_CONFIG)) expect(config.emptyHint.length).toBeGreaterThan(20);
  });

  it("an empty module says so, explains it, and offers to create when allowed", () => {
    const el = render(<CmsModuleList module="sermons" data={[]} canCreate {...perms} />);
    expect(el.querySelector("h2")?.textContent).toBe("No sermons yet");
    expect(el.textContent).toContain(CMS_CONFIG.sermons.emptyHint);
    const links = [...el.querySelectorAll('a[href="/admin/sermons/new"]')];
    expect(links).toHaveLength(2); // header and empty state
    expect(links.every((a) => a.querySelector("button") === null)).toBe(true); // no button inside a link
    expect(el.querySelector('input[type="search"]')).toBeNull(); // nothing to search
    expect(el.querySelector("table")).toBeNull();
  });

  it("offers no create action without permission", () => {
    const el = render(<CmsModuleList module="sermons" data={[]} canCreate={false} {...perms} />);
    expect(el.querySelector("h2")?.textContent).toBe("No sermons yet");
    expect(el.querySelector('a[href="/admin/sermons/new"]')).toBeNull();
  });

  it("a search with no matches names the search and clears it", () => {
    const el = render(<CmsModuleList module="sermons" data={[sermon("a", "Anchored in Hope"), sermon("b", "Grace Abounds")]} canCreate {...perms} />);
    const input = el.querySelector<HTMLInputElement>('input[type="search"]')!;
    expect(input.getAttribute("aria-label")).toBe("Search sermons");

    type(input, "hope");
    expect(el.querySelector('[role="status"]')?.textContent).toBe("1 sermon found");
    expect(el.textContent).toContain("Anchored in Hope");

    type(input, "zebra");
    expect(el.querySelector("h2")?.textContent).toBe("No sermons match “zebra”");
    expect(el.querySelector('[role="status"]')?.textContent).toBe("0 sermons found");
    expect(el.textContent).not.toContain("No sermons yet");

    const clear = [...el.querySelectorAll("button")].find((b) => b.textContent === "Clear search")!;
    act(() => clear.click());
    expect(input.value).toBe("");
    expect(document.activeElement).toBe(input);
    expect(el.textContent).toContain("Grace Abounds");
    expect(el.querySelector('[role="status"]')?.textContent).toBe("");
  });

  it("Escape in the search box clears it", () => {
    const el = render(<CmsModuleList module="sermons" data={[sermon("a", "Anchored in Hope")]} canCreate {...perms} />);
    const input = el.querySelector<HTMLInputElement>('input[type="search"]')!;
    type(input, "zebra");
    act(() => input.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })));
    expect(input.value).toBe("");
  });

  it("a sortable module with no matches shows the same no-results state", () => {
    const el = render(<CmsModuleList module="ministries" data={[{ id: "m", name: "Youth", title: "Youth", status: "published" } as unknown as CmsDocument]} canCreate {...perms} />);
    type(el.querySelector<HTMLInputElement>('input[type="search"]')!, "zebra");
    expect(el.querySelector("h2")?.textContent).toBe("No ministries match “zebra”");
  });
});
