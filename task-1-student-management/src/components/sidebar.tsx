"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity, BookOpen, CalendarDays, CalendarRange, ChartNoAxesColumn, CheckSquare,
  ChevronLeft, ClipboardList, CreditCard, FileBadge, GraduationCap, LayoutDashboard,
  ListChecks, Settings, Users, Wallet, X, Bell, UserRound, MessageSquareText,
  Building2,
} from "lucide-react";
import type { PortalRole } from "@/lib/auth";

const navigation = {
  ADMIN: [
    { group: "INSTITUTION", links: [["/admin/dashboard", "Overview", LayoutDashboard], ["/admin/students", "Student Records", Users], ["/admin/faculty", "Faculty", GraduationCap]] },
    { group: "ACADEMICS", links: [["/admin/departments", "Departments", Building2], ["/admin/programmes", "Programmes", GraduationCap], ["/admin/courses", "Courses", BookOpen], ["/admin/semesters", "Semesters", CalendarRange], ["/admin/timetable", "Timetable", CalendarDays], ["/admin/attendance", "Attendance", CheckSquare], ["/admin/examinations", "Examinations & Results", ClipboardList]] },
    { group: "ADMINISTRATION", links: [["/admin/finance", "Finance", Wallet], ["/admin/student-services", "Student Services", MessageSquareText], ["/admin/account-approvals", "Account Approvals", Users], ["/admin/certificates", "Certificates", FileBadge], ["/admin/reports", "Reports", ChartNoAxesColumn], ["/admin/notifications", "Notifications", Bell], ["/admin/settings", "Settings", Settings]] },
  ],
  FACULTY: [
    { group: "FACULTY WORKSPACE", links: [["/faculty/dashboard", "Overview", LayoutDashboard], ["/faculty/profile", "My Profile", UserRound], ["/faculty/courses", "My Courses", BookOpen], ["/faculty/students", "Student Records", Users], ["/faculty/timetable", "Timetable", CalendarDays], ["/faculty/attendance", "Attendance", CheckSquare], ["/faculty/assessments", "Internal Assessment", ListChecks], ["/faculty/marks", "Marks", ClipboardList], ["/faculty/examinations", "Examinations", CalendarRange], ["/faculty/notifications", "Notifications", Bell]] },
  ],
  STUDENT: [
    { group: "STUDENT WORKSPACE", links: [["/student/dashboard", "Overview", LayoutDashboard], ["/student/profile", "My Profile", UserRound], ["/student/courses", "My Courses", BookOpen], ["/student/timetable", "Timetable", CalendarDays], ["/student/attendance", "Attendance", Activity], ["/student/examinations", "Examinations", CalendarRange], ["/student/results", "Results", ClipboardList], ["/student/hall-ticket", "Hall Ticket", FileBadge], ["/student/fees", "Fees", CreditCard], ["/student/payment-history", "Payment History", Wallet], ["/student/certificates", "Certificates", FileBadge], ["/student/requests", "Student Services", MessageSquareText], ["/student/notifications", "Notifications", Bell]] },
  ],
} as const;

type LinkItem = readonly [string, string, typeof LayoutDashboard];

export function Sidebar({
  role,
  userName,
  institutionName,
  academicYear,
  semester,
  collapsed,
  mobileOpen,
  onToggle,
  onClose,
}: {
  role: PortalRole;
  userName: string;
  institutionName: string;
  academicYear: string;
  semester: string;
  collapsed: boolean;
  mobileOpen: boolean;
  onToggle: () => void;
  onClose: () => void;
}) {
  const pathname = usePathname();
  const links = navigation[role] as readonly { group: string; links: readonly LinkItem[] }[];
  const compact = collapsed && !mobileOpen;
  return (
    <>
      {mobileOpen && <button className="fixed inset-0 z-40 bg-slate-950/30 lg:hidden" aria-label="Close navigation" onClick={onClose} />}
      <aside className={`fixed inset-y-0 left-0 z-50 flex flex-col border-r border-slate-300 bg-white transition-[width,transform] duration-150 ${compact ? "w-[76px]" : "w-[250px]"} ${mobileOpen ? "translate-x-0" : "-translate-x-full"} lg:translate-x-0`}>
        <div className={`flex h-[72px] shrink-0 items-center border-b border-slate-200 ${compact ? "justify-center px-2" : "justify-between px-4"}`}>
          <Link href={role === "ADMIN" ? "/admin/dashboard" : role === "FACULTY" ? "/faculty/dashboard" : "/student/dashboard"} onClick={onClose} className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center bg-[#183153] text-white"><GraduationCap size={19}/></div>
            {!compact && <div><div className="text-[15px] font-bold tracking-tight text-[#183153]">EduManage</div><div className="max-w-40 truncate text-[10px] font-medium uppercase tracking-[.08em] text-slate-500">{institutionName}</div></div>}
          </Link>
          {!compact && <button onClick={onClose} aria-label="Close navigation" className="p-1 text-slate-500 lg:hidden"><X size={17}/></button>}
        </div>
        {!compact && <div className="border-b border-slate-200 px-4 py-3"><div className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">Academic year</div><div className="mt-1 flex justify-between gap-2 text-xs font-medium text-slate-700"><span>{academicYear}</span><span>{semester}</span></div></div>}
        <nav className="flex-1 overflow-y-auto px-2 py-3">
          {links.map(({ group, links: groupLinks }) => (
            <div key={group} className="mb-4">
              {!compact && <div className="px-2 pb-1.5 pt-1 text-[10px] font-semibold tracking-[.12em] text-slate-400">{group}</div>}
              {groupLinks.map(([href, label, Icon]) => {
                const active = pathname === href || (href !== "/" && pathname.startsWith(href));
                return <Link key={href} href={href} onClick={onClose} title={compact ? label : undefined} className={`mb-0.5 flex h-9 items-center gap-3 border-l-2 px-2.5 text-[13px] font-medium ${compact ? "justify-center" : ""} ${active ? "border-[#315B85] bg-[#edf2f7] text-[#183153]" : "border-transparent text-slate-600 hover:bg-slate-50 hover:text-slate-900"}`}><Icon size={16} strokeWidth={1.8}/>{!compact && label}</Link>;
              })}
            </div>
          ))}
        </nav>
        <div className="border-t border-slate-200 p-3">
          <div className={`flex items-center ${compact ? "justify-center" : "gap-2.5"}`}>
            <div className="flex h-8 w-8 shrink-0 items-center justify-center bg-slate-200 text-xs font-bold text-slate-700">{userName.split(" ").map((part) => part[0]).slice(0, 2).join("")}</div>
            {!compact && <div className="min-w-0"><div className="truncate text-xs font-semibold text-slate-800">{userName}</div><div className="text-[11px] text-slate-500">{role === "ADMIN" ? "Administrator" : role === "FACULTY" ? "Faculty" : "Student"}</div></div>}
            <button onClick={onToggle} aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"} className="ml-auto hidden p-1 text-slate-500 hover:bg-slate-100 lg:block"><ChevronLeft size={16} className={collapsed ? "rotate-180" : ""}/></button>
          </div>
        </div>
      </aside>
    </>
  );
}
