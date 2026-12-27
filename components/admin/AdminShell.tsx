"use client";

import { useState, type ReactNode } from "react";
import { Toaster } from "react-hot-toast";
import { AdminAuthProvider } from "@/components/admin/AdminAuthProvider";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { AdminMobileNav } from "@/components/admin/AdminMobileNav";
import { NewVersionBar } from "@/components/admin/NewVersionBar";
import type { AdminSession } from "@/lib/auth";

export function AdminShell({
  session,
  appVersion = "",
  children,
}: {
  session: AdminSession;
  /** The version this page was rendered by; see NewVersionBar. */
  appVersion?: string;
  children: ReactNode;
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <AdminAuthProvider session={session}>
      <div className="min-h-screen bg-[#f4f6f4]">
        {/* First focusable element: lets keyboard users skip the sidebar and
            header that repeat on every admin page. */}
        <a
          href="#admin-main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-60 focus:rounded-md focus:bg-stonehill-primary focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white focus:outline-hidden focus:ring-2 focus:ring-stonehill-accent focus:ring-offset-2"
        >
          Skip to main content
        </a>
        <AdminMobileNav
          session={session}
          sidebarOpen={sidebarOpen}
          setSidebarOpen={setSidebarOpen}
        />
        <AdminSidebar session={session} />

        <div className="flex min-h-screen flex-col md:pl-72">
          <AdminHeader onMenuClick={() => setSidebarOpen(true)} />
          <main id="admin-main" tabIndex={-1} className="flex-1 px-4 py-8 focus:outline-hidden sm:px-6 lg:px-8">
            <div className="mx-auto max-w-7xl">{children}</div>
          </main>
        </div>
      </div>
      <NewVersionBar version={appVersion} />
      <Toaster
        position="bottom-right"
        toastOptions={{
          style: {
            borderRadius: "8px",
            background: "#1a2e1a",
            color: "#f7f1e5",
            fontSize: "0.875rem",
          },
          success: {
            iconTheme: { primary: "#c5a355", secondary: "#1a2e1a" },
          },
          error: {
            iconTheme: { primary: "#ef4444", secondary: "#1a2e1a" },
          },
        }}
      />
    </AdminAuthProvider>
  );
}
