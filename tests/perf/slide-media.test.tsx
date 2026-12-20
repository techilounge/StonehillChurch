// @vitest-environment jsdom
/**
 * PERF-001: carousels request only the visible slide's media, then the slide
 * ahead once that has loaded, and the slide behind when the visitor shows
 * intent. Requested slides stay, so fades back never go blank.
 */
import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { describe, expect, it } from "vitest";
import { slidesToShow, useSlideMedia, wrapIndex } from "@/lib/hooks/useSlideMedia";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const all = () => true;

describe("slidesToShow", () => {
  it("shows only the current slide until its media loads", () => {
    expect(slidesToShow({ count: 4, current: 0, loaded: new Set(), intent: false, hasMedia: all })).toEqual([0]);
  });

  it("adds the slide ahead once the current one has loaded, wrapping at the end", () => {
    expect(slidesToShow({ count: 4, current: 0, loaded: new Set([0]), intent: false, hasMedia: all })).toEqual([0, 1]);
    expect(slidesToShow({ count: 4, current: 3, loaded: new Set([3]), intent: false, hasMedia: all })).toEqual([3, 0]);
  });

  it("treats a slide without media as loaded", () => {
    expect(slidesToShow({ count: 3, current: 1, loaded: new Set(), intent: false, hasMedia: (i) => i !== 1 })).toEqual([1, 2]);
  });

  it("adds the slide behind on intent", () => {
    expect(slidesToShow({ count: 4, current: 0, loaded: new Set(), intent: true, hasMedia: all })).toEqual([0, 3]);
  });

  it("handles single and empty carousels", () => {
    expect(slidesToShow({ count: 1, current: 0, loaded: new Set([0]), intent: true, hasMedia: all })).toEqual([0]);
    expect(slidesToShow({ count: 0, current: 0, loaded: new Set(), intent: true, hasMedia: all })).toEqual([]);
    expect(wrapIndex(-1, 0)).toBe(0);
  });
});

describe("useSlideMedia", () => {
  type Api = ReturnType<typeof useSlideMedia>;
  function mount(count: number) {
    let api!: Api;
    let setCurrent!: (n: number) => void;
    function Harness() {
      const [current, set] = React.useState(0);
      setCurrent = set;
      api = useSlideMedia(count, current, all);
      return null;
    }
    const root = createRoot(document.createElement("div"));
    act(() => root.render(<Harness />));
    const shown = () => Array.from({ length: count }, (_, i) => i).filter((i) => api.isShown(i));
    return { shown, api: () => api, go: (n: number) => act(() => setCurrent(n)), unmount: () => act(() => root.unmount()) };
  }

  it("walks ahead one slide at a time and keeps what it has shown", () => {
    const c = mount(5);
    expect(c.shown()).toEqual([0]);
    act(() => c.api().markLoaded(0));
    expect(c.shown()).toEqual([0, 1]);
    c.go(1);
    expect(c.shown()).toEqual([0, 1]); // slide 2 waits for slide 1 to load
    act(() => c.api().markLoaded(1));
    expect(c.shown()).toEqual([0, 1, 2]);
    act(() => c.api().showIntent());
    expect(c.shown()).toEqual([0, 1, 2]); // the slide behind (0) was already shown
    c.go(0);
    expect(c.shown()).toEqual([0, 1, 2, 4]); // intent: the slide behind 0 wraps to 4
    c.unmount();
  });

  it("a jump straight to a far slide shows it at once", () => {
    const c = mount(5);
    c.go(3);
    expect(c.shown()).toEqual([0, 3]);
    c.unmount();
  });
});
