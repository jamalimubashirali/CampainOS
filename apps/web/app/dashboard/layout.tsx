"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Zap,
  LayoutDashboard,
  Rocket,
  Users,
  Plug,
  Brain,
  Settings,
  ChevronLeft,
  Plus,
} from "lucide-react";

const navItems = [
  { href: "/dashboard", icon: LayoutDashboard, label: "Overview" },
  { href: "/dashboard/campaigns", icon: Rocket, label: "Campaigns" },
  { href: "/dashboard/clients", icon: Users, label: "Clients" },
  { href: "/dashboard/integrations", icon: Plug, label: "Integrations" },
  { href: "/dashboard/memory", icon: Brain, label: "Memory" },
  { href: "/dashboard/settings", icon: Settings, label: "Settings" },
];

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);

  return (
    <div className="flex h-screen overflow-hidden bg-ink-deep">
      {/* ── Sidebar ──────────────────────────────────────────────── */}
      <aside
        className={`flex flex-col border-r border-voltage/8 bg-ink transition-all duration-300 ${
          collapsed ? "w-16" : "w-60"
        }`}
      >
        {/* Logo */}
        <div className="flex h-16 items-center gap-3 border-b border-voltage/8 px-4">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-voltage">
            <Zap className="h-4 w-4 text-white" />
          </div>
          {!collapsed && (
            <span className="text-sm font-semibold tracking-tight">
              CampaignOS
            </span>
          )}
        </div>

        {/* New Campaign CTA */}
        <div className="px-3 pt-4 pb-2">
          <Link
            href="/dashboard/campaigns/new"
            className={`flex items-center justify-center gap-2 rounded-lg bg-voltage px-3 py-2 text-xs font-medium text-white transition-all hover:bg-voltage-hover hover:shadow-md hover:shadow-voltage/20 ${
              collapsed ? "px-0" : ""
            }`}
          >
            <Plus className="h-4 w-4 shrink-0" />
            {!collapsed && "New Campaign"}
          </Link>
        </div>

        {/* Nav Items */}
        <nav className="flex-1 space-y-0.5 px-3 py-2">
          {navItems.map(({ href, icon: Icon, label }) => {
            const isActive =
              href === "/dashboard"
                ? pathname === "/dashboard"
                : pathname.startsWith(href);

            return (
              <Link
                key={href}
                href={href}
                className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-all ${
                  isActive
                    ? "bg-voltage/10 text-voltage font-medium"
                    : "text-muted-text hover:bg-ink-surface hover:text-platinum"
                }`}
                title={collapsed ? label : undefined}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {!collapsed && label}
              </Link>
            );
          })}
        </nav>

        {/* Collapse toggle */}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="flex h-10 items-center justify-center border-t border-voltage/8 text-muted-text hover:text-platinum transition-colors"
        >
          <ChevronLeft
            className={`h-4 w-4 transition-transform ${
              collapsed ? "rotate-180" : ""
            }`}
          />
        </button>
      </aside>

      {/* ── Main Content ─────────────────────────────────────────── */}
      <main className="flex-1 overflow-y-auto">
        <div className="p-8">{children}</div>
      </main>
    </div>
  );
}
