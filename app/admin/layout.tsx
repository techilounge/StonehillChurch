import type { Metadata, Viewport } from "next";
import "../globals.css";
import { RootDocument, rootMetadata, rootViewport } from "../rootDocument";

export async function generateMetadata(): Promise<Metadata> {
  return rootMetadata();
}

export const viewport: Viewport = rootViewport;

// The admin is English only.
export default function AdminRootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <RootDocument lang="en">{children}</RootDocument>;
}
