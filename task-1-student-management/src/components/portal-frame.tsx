"use client";

import { useState } from "react";
import { Sidebar } from "@/components/sidebar";
import { Topbar, type NotificationItem } from "@/components/topbar";
import type { PortalRole } from "@/lib/auth";

export function PortalFrame({
  title,
  role,
  userName,
  institutionName,
  academicYear,
  semester,
  notifications,
  unreadCount,
  children,
}: {
  title: string;
  role: PortalRole;
  userName: string;
  institutionName: string;
  academicYear: string;
  semester: string;
  notifications: NotificationItem[];
  unreadCount: number;
  children: React.ReactNode;
}) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  return (
    <div className="min-h-screen bg-[#F5F7FA]">
      <Sidebar
        role={role}
        userName={userName}
        institutionName={institutionName}
        academicYear={academicYear}
        semester={semester}
        collapsed={collapsed}
        mobileOpen={mobileOpen}
        onToggle={() => setCollapsed((value) => !value)}
        onClose={() => setMobileOpen(false)}
      />
      <div className={`min-h-screen transition-[padding] duration-150 ${collapsed ? "lg:pl-[76px]" : "lg:pl-[250px]"}`}>
        <Topbar title={title} role={role} userName={userName} institutionName={institutionName} academicYear={academicYear} notifications={notifications} unreadCount={unreadCount} onMenu={() => setMobileOpen(true)}/>
        <main className="mx-auto max-w-[1600px] p-4 sm:p-5 lg:p-6">{children}</main>
      </div>
    </div>
  );
}
