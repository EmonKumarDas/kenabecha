"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  ShoppingBag,
  Package,
  Layers,
  Tag,
  Sliders,
  Users,
  Settings,
  ShieldAlert,
  LogOut,
  ExternalLink,
  Lock,
  Menu,
  X,
  ShieldCheck,
} from "lucide-react";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [adminName, setAdminName] = useState("Admin");
  const [adminRole, setAdminRole] = useState<string>("Admin");
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [authChecked, setAuthChecked] = useState(false);

  useEffect(() => {
    let isMounted = true;
    fetch("/api/admin/me")
      .then((res) => {
        if (res.status === 401 || res.status === 403) {
          router.replace("/admin/login");
          return null;
        }
        return res.json();
      })
      .then((data) => {
        if (isMounted && data && data.success && data.user) {
          setAdminName(data.user.name || "Administrator");
          setAdminRole(data.user.role || "Admin");
          setIsSuperAdmin(Boolean(data.user.isSuperAdmin));
          setAuthChecked(true);
        } else if (isMounted && (!data || !data.success)) {
          router.replace("/admin/login");
        }
      })
      .catch(() => {
        if (isMounted) router.replace("/admin/login");
      });

    return () => {
      isMounted = false;
    };
  }, [router]);

  const handleLogout = async () => {
    try {
      await fetch("/api/admin/logout", { method: "POST" });
      router.push("/admin/login");
    } catch {
      router.push("/admin/login");
    }
  };

  const navItems = [
    { label: "Dashboard", href: "/admin", icon: LayoutDashboard },
    { label: "Hero Slides", href: "/admin/hero-slides", icon: Sliders },
    { label: "Orders", href: "/admin/orders", icon: ShoppingBag },
    { label: "Products", href: "/admin/products", icon: Package },
    { label: "Categories", href: "/admin/categories", icon: Layers },
    { label: "Coupons", href: "/admin/coupons", icon: Tag },
    ...(isSuperAdmin ? [{ label: "Staff", href: "/admin/staff", icon: Users }] : []),
    { label: "Settings", href: "/admin/settings", icon: Settings },
    { label: "Audit Logs", href: "/admin/audit-logs", icon: ShieldAlert },
    { label: "DB Encryption", href: "/admin/database-security", icon: Lock },
  ];

  if (!authChecked) {
    return (
      <div className="min-h-screen bg-stone-900 flex flex-col items-center justify-center text-white">
        <div className="w-10 h-10 border-3 border-emerald-500 border-t-transparent rounded-full animate-spin mb-4" />
        <p className="text-stone-400 text-sm font-medium">Verifying administrator credentials...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-stone-100 flex flex-col selection:bg-emerald-800 selection:text-white">
      {/* Top Navbar */}
      <header className="bg-stone-900 text-white sticky top-0 z-40 border-b border-stone-800 shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Link href="/admin" className="flex items-center gap-2">
                <div className="relative h-9 w-36 bg-white/10 rounded-lg p-1">
                  <Image
                    src="/images/Logo.png"
                    alt="Kenabecha Admin"
                    fill
                    sizes="144px"
                    className="object-contain object-left brightness-125"
                  />
                </div>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded tracking-wide border ${
                  isSuperAdmin
                    ? "bg-amber-950 text-amber-300 border-amber-600/50"
                    : "bg-emerald-900 text-emerald-200 border-emerald-700/50"
                }`}>
                  {adminRole.toUpperCase()}
                </span>
              </Link>
            </div>

            <div className="flex items-center gap-4 text-xs">
              <Link
                href="/"
                target="_blank"
                className="hidden sm:flex items-center gap-1.5 text-stone-300 hover:text-white bg-stone-800 px-3 py-1.5 rounded-lg border border-stone-700 transition"
              >
                <span>View Storefront</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </Link>

              <div className="hidden sm:flex items-center gap-2 text-stone-300">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                <span className="font-semibold">{adminName}</span>
              </div>

              <button
                onClick={handleLogout}
                className="flex items-center gap-1 px-3 py-1.5 bg-rose-950/80 hover:bg-rose-900 text-rose-200 rounded-lg border border-rose-800/60 font-semibold transition"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Logout</span>
              </button>

              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="lg:hidden p-1.5 text-stone-400 hover:text-white rounded"
              >
                {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>
        </div>

        {/* Navigation Tabs Bar */}
        <div className="bg-stone-950/70 border-t border-stone-800/60">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <nav className="hidden lg:flex items-center gap-1 py-1.5 overflow-x-auto text-xs">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex items-center gap-2 px-3 py-1.5 rounded-lg font-medium transition ${
                      isActive
                        ? "bg-emerald-800 text-white shadow-xs"
                        : "text-stone-400 hover:text-stone-200 hover:bg-stone-800/60"
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </div>
        </div>

        {/* Mobile menu dropdown */}
        {mobileMenuOpen && (
          <div className="lg:hidden bg-stone-900 border-t border-stone-800 p-4 space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold ${
                    isActive ? "bg-emerald-800 text-white" : "text-stone-300 hover:bg-stone-800"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </div>
        )}
      </header>

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {children}
      </main>
    </div>
  );
}
