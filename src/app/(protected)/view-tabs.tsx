"use client";

import { usePathname, useSearchParams } from "next/navigation";

export function ViewTabs({ isAdmin = false }: { isAdmin?: boolean }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const qs = searchParams.toString();
  const suffix = qs ? `?${qs}` : "";

  const tabs = [
    { href: `/${suffix}`, label: "Lista", active: pathname === "/" },
    { href: `/calendar${suffix}`, label: "Calendário", active: pathname === "/calendar" },
    ...(isAdmin
      ? [{ href: "/admin", label: "Admin", active: pathname === "/admin" }]
      : []),
  ];

  return (
    <nav className="flex items-center gap-4">
      {tabs.map((tab) => (
        <a
          key={tab.href}
          href={tab.href}
          className={tab.active ? "font-semibold text-blue-600" : "text-sm"}
        >
          {tab.label}
        </a>
      ))}
    </nav>
  );
}
