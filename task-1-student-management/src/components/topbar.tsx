"use client";

import { useState } from "react";
import { Bell, Menu, Check, ChevronDown, LogOut } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { markAllNotificationsRead, markNotificationRead } from "@/app/actions";
import { logoutAction } from "@/app/auth-actions";
import type { PortalRole } from "@/lib/auth";

export type NotificationItem = {
  id: string;
  category: string;
  title: string;
  message: string;
  href: string | null;
  readAt: string | null;
  createdAt: string;
};

export function Topbar({
  title,
  role,
  userName,
  institutionName,
  academicYear,
  notifications,
  unreadCount,
  onMenu,
}: {
  title: string;
  role: PortalRole;
  userName: string;
  institutionName: string;
  academicYear: string;
  notifications: NotificationItem[];
  unreadCount: number;
  onMenu: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const router = useRouter();
  const unread = unreadCount;
  const roleLabel = role === "ADMIN" ? "Administrator" : role === "FACULTY" ? "Faculty" : "Student";
  return (
    <header className="sticky top-0 z-30 flex min-h-[64px] items-center justify-between border-b border-slate-300 bg-white px-4 sm:px-6">
      <div className="flex items-center gap-3">
        <button onClick={onMenu} aria-label="Open navigation" className="p-1 text-slate-600 lg:hidden"><Menu size={19}/></button>
        <div>
          <div className="hidden text-[10px] font-medium uppercase tracking-[.12em] text-slate-400 sm:block">{institutionName}</div>
          <nav aria-label="Breadcrumbs" className="hidden text-[10px] text-slate-500 sm:block"><ol className="flex items-center gap-1"><li>{roleLabel}</li><li aria-hidden="true">/</li><li aria-current="page">{title}</li></ol></nav>
          <h1 className="text-[17px] font-semibold leading-6 text-[#202B3C]">{title}</h1>
        </div>
      </div>
      <div className="flex items-center gap-3">
        <div className="relative">
          <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-label={`Notifications, ${unread} unread`} className="relative flex h-9 w-9 items-center justify-center border border-slate-300 text-slate-600 hover:bg-slate-50"><Bell size={17}/>{unread > 0 && <span className="absolute -right-1 -top-1 min-w-4 bg-[#315B85] px-1 text-[9px] leading-4 text-white">{unread}</span>}</button>
          {open && <div className="absolute right-0 top-11 z-50 w-[min(360px,calc(100vw-2rem))] border border-slate-300 bg-white shadow-lg">
            <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3"><div className="text-sm font-semibold">Notifications</div>{unread > 0 && <form action={async () => { await markAllNotificationsRead(); router.refresh(); }}><button className="text-xs font-medium text-[#315B85]">Mark all read</button></form>}</div>
            <div className="max-h-80 overflow-y-auto">{notifications.length ? notifications.map((notification) => <div key={notification.id} className={`border-b border-slate-100 px-4 py-3 last:border-0 ${notification.readAt ? "" : "bg-slate-50"}`}><div className="flex items-start gap-2"><div className="min-w-0 flex-1"><div className="flex items-center gap-2"><span className="text-[10px] font-semibold uppercase tracking-wide text-[#315B85]">{notification.category}</span>{!notification.readAt && <span className="h-1.5 w-1.5 bg-[#315B85]"/>}</div><div className="mt-1 text-sm font-medium text-slate-800">{notification.title}</div><p className="mt-0.5 text-xs leading-5 text-slate-600">{notification.message}</p><time className="mt-1 block text-[10px] text-slate-400">{new Date(notification.createdAt).toLocaleString()}</time></div>{!notification.readAt && <form action={async () => { await markNotificationRead(notification.id); router.refresh(); }}><button className="p-1 text-slate-400 hover:text-[#237A57]" aria-label="Mark notification as read"><Check size={15}/></button></form>}</div></div>) : <div className="px-4 py-8 text-center text-sm text-slate-500">No notifications yet.</div>}</div>
            <a href={role === "STUDENT" ? "/student/notifications" : role === "FACULTY" ? "/faculty/notifications" : "/admin/notifications"} onClick={() => setOpen(false)} className="block border-t border-slate-200 px-4 py-2.5 text-center text-xs font-semibold text-[#315B85]">Notification history</a>
          </div>}
        </div>
        <div className="relative">
          <button type="button" onClick={() => setProfileOpen((value) => !value)} aria-expanded={profileOpen} aria-label="Open profile menu" className="flex items-center gap-2 border-l border-slate-200 pl-3 text-left">
            <span className="hidden sm:block"><span className="block max-w-36 truncate text-xs font-semibold text-slate-700">{userName}</span><span className="block text-[10px] text-slate-500">{roleLabel} · {academicYear}</span></span>
            <ChevronDown size={15} className="text-slate-500"/>
          </button>
          {profileOpen && <div className="absolute right-0 top-11 z-50 w-56 border border-slate-300 bg-white shadow-lg">
            <div className="border-b border-slate-200 px-4 py-3"><div className="text-sm font-semibold text-slate-800">{userName}</div><div className="mt-0.5 truncate text-xs text-slate-500">{roleLabel} · {academicYear}</div></div>
            {role === "STUDENT" && <Link href="/student/profile" onClick={() => setProfileOpen(false)} className="block px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50">My profile</Link>}
            {role === "FACULTY" && <Link href="/faculty/profile" onClick={() => setProfileOpen(false)} className="block px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50">My profile</Link>}
            <form action={logoutAction}><button className="flex w-full items-center gap-2 border-t border-slate-200 px-4 py-2.5 text-left text-sm font-medium text-red-800 hover:bg-red-50"><LogOut size={15}/>Sign out</button></form>
          </div>}
        </div>
      </div>
    </header>
  );
}
