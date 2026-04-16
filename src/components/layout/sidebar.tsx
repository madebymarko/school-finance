"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import type { Role } from "@/generated/prisma/client";
import {
  LayoutDashboard,
  Users,
  DollarSign,
  FileText,
  CreditCard,
  Receipt,
  AlertTriangle,
  BarChart3,
  Settings,
  Home,
  Upload,
  GraduationCap,
} from "lucide-react";

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
}

interface NavGroup {
  title: string;
  items: NavItem[];
  roles?: Role[];
}

const navGroups: NavGroup[] = [
  {
    title: "Main",
    items: [
      { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
    ],
    roles: ["SUPER_ADMIN", "SCHOOL_ADMIN", "ACCOUNTANT"],
  },
  {
    title: "Management",
    items: [
      { label: "Students", href: "/students", icon: Users },
      { label: "Fee Structures", href: "/fee-structures", icon: DollarSign },
      { label: "Invoices", href: "/invoices", icon: FileText },
      { label: "Payments", href: "/payments", icon: CreditCard },
      { label: "Receipts", href: "/receipts", icon: Receipt },
    ],
    roles: ["SUPER_ADMIN", "SCHOOL_ADMIN", "ACCOUNTANT"],
  },
  {
    title: "Monitoring",
    items: [
      { label: "Arrears", href: "/arrears", icon: AlertTriangle },
      { label: "Reports", href: "/reports", icon: BarChart3 },
    ],
    roles: ["SUPER_ADMIN", "SCHOOL_ADMIN", "ACCOUNTANT"],
  },
  {
    title: "System",
    items: [
      { label: "Settings", href: "/settings", icon: Settings },
    ],
    roles: ["SUPER_ADMIN", "SCHOOL_ADMIN"],
  },
  {
    title: "Parent Portal",
    items: [
      { label: "My Dashboard", href: "/parent-portal", icon: Home },
      { label: "My Invoices", href: "/parent-portal/invoices", icon: FileText },
      { label: "My Payments", href: "/parent-portal/payments", icon: CreditCard },
      { label: "Upload Slip", href: "/parent-portal/upload", icon: Upload },
    ],
    roles: ["PARENT"],
  },
];

interface SidebarProps {
  role: Role;
  className?: string;
}

export function Sidebar({ role, className }: SidebarProps) {
  const pathname = usePathname();

  const filteredGroups = navGroups.filter(
    (group) => !group.roles || group.roles.includes(role)
  );

  return (
    <aside
      className={cn(
        "flex h-full w-64 flex-col border-r bg-card",
        className
      )}
    >
      <div className="flex h-14 items-center border-b px-4">
        <GraduationCap className="mr-2 h-6 w-6 text-primary" />
        <span className="text-lg font-bold">School Finance</span>
      </div>

      <nav className="flex-1 overflow-y-auto p-3">
        {filteredGroups.map((group) => (
          <div key={group.title} className="mb-4">
            <p className="mb-1 px-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              {group.title}
            </p>
            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const isActive =
                  pathname === item.href ||
                  (item.href !== "/dashboard" &&
                    item.href !== "/parent-portal" &&
                    pathname.startsWith(item.href));

                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className={cn(
                        "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                        isActive
                          ? "bg-primary text-primary-foreground"
                          : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                      )}
                    >
                      <item.icon className="h-4 w-4 shrink-0" />
                      {item.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>
    </aside>
  );
}
