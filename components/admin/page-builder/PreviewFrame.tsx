"use client";

import * as React from "react";
import { createPortal } from "react-dom";

/**
 * Renders its children inside an iframe of the given width, so the page's
 * responsive (media-query) styles respond to the preview width rather than
 * the admin window. The iframe has no address of its own; the site's
 * stylesheets are copied in, and React portals keep every context provider.
 */
export function PreviewFrame({
  width,
  title,
  children,
}: {
  width: number | null;
  title: string;
  children: React.ReactNode;
}) {
  const frameRef = React.useRef<HTMLIFrameElement>(null);
  const [mountNode, setMountNode] = React.useState<HTMLElement | null>(null);

  React.useEffect(() => {
    const frame = frameRef.current;
    const doc = frame?.contentDocument;
    if (!frame || !doc) return;
    doc.open();
    doc.write("<!DOCTYPE html><html><head><meta charset=\"utf-8\"></head><body></body></html>");
    doc.close();
    for (const node of Array.from(document.querySelectorAll('link[rel="stylesheet"], style'))) {
      doc.head.appendChild(node.cloneNode(true));
    }
    // Font variables and theme classes live on <html> / <body>.
    doc.documentElement.className = document.documentElement.className;
    doc.documentElement.lang = document.documentElement.lang;
    doc.body.className = "bg-white";
    const root = doc.createElement("div");
    doc.body.appendChild(root);
    // Links in the preview would load inside the frame; keep it on this page.
    const stopLinks = (e: MouseEvent) => {
      if ((e.target as Element | null)?.closest?.("a[href]")) e.preventDefault();
    };
    doc.addEventListener("click", stopLinks);
    // Escape inside the frame closes the preview like it does outside it.
    const forwardEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    };
    doc.addEventListener("keydown", forwardEscape);
    setMountNode(root);
    return () => {
      doc.removeEventListener("click", stopLinks);
      doc.removeEventListener("keydown", forwardEscape);
      setMountNode(null);
    };
  }, []);

  return (
    <>
      <iframe
        ref={frameRef}
        title={title}
        className="h-full border-0 bg-white shadow-xl motion-safe:transition-[width] duration-200"
        style={{ width: width ? `${width}px` : "100%", maxWidth: "100%" }}
      />
      {mountNode && createPortal(children, mountNode)}
    </>
  );
}
