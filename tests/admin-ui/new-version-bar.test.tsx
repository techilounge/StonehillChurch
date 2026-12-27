// @vitest-environment jsdom
/** The admin offers a reload when production runs a newer version than this tab. */
import React, { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";
import { NewVersionBar } from "@/components/admin/NewVersionBar";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root | null = null;
let host: HTMLDivElement | null = null;

afterEach(() => {
  act(() => root?.unmount());
  host?.remove();
  root = null;
  host = null;
  vi.unstubAllGlobals();
});

async function renderWith(version: string, served: string | Error) {
  const fetchMock = vi.fn(async () => {
    if (served instanceof Error) throw served;
    return new Response(JSON.stringify({ version: served }), { status: 200 });
  });
  vi.stubGlobal("fetch", fetchMock);
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
  await act(async () => {
    root!.render(<NewVersionBar version={version} />);
  });
  await act(async () => {
    await Promise.resolve();
  });
  return fetchMock;
}

describe("NewVersionBar", () => {
  it("shows a reload bar when production runs another version", async () => {
    const fetchMock = await renderWith("aaa111", "bbb222");
    expect(host!.textContent).toContain("The admin has been updated.");
    expect(host!.textContent).toContain("Reload now");
    // Without cookies, so Vercel does not route the check to this tab's old deployment.
    expect(fetchMock).toHaveBeenCalledWith("/api/version", expect.objectContaining({ credentials: "omit", cache: "no-store" }));
  });

  it("stays hidden when the versions match", async () => {
    await renderWith("aaa111", "aaa111");
    expect(host!.textContent).toBe("");
  });

  it("does nothing locally (no version) and when the check fails", async () => {
    const fetchMock = await renderWith("", "bbb222");
    expect(fetchMock).not.toHaveBeenCalled();
    expect(host!.textContent).toBe("");
    act(() => root?.unmount());
    host?.remove();
    await renderWith("aaa111", new Error("offline"));
    expect(host!.textContent).toBe("");
  });
});
