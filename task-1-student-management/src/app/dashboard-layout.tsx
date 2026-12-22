import { redirect } from "next/navigation";
import { PortalFrame } from "@/components/portal-frame";
import { getAuthContext, type AuthContext, type PortalRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

type LayoutProps = {
  title: string;
  children: React.ReactNode;
  context: AuthContext;
  institutionName: string;
  academicYear: string;
  semester: string;
  unreadCount: number;
  notifications: {
    id: string;
    category: string;
    title: string;
    message: string;
    href: string | null;
    readAt: string | null;
    createdAt: string;
  }[];
};

function RoleLayout({ title, children, context, institutionName, academicYear, semester, unreadCount, notifications, role }: LayoutProps & { role: PortalRole }) {
  return <PortalFrame title={title} role={role} userName={context.user.name} institutionName={institutionName} academicYear={academicYear} semester={semester} unreadCount={unreadCount} notifications={notifications}>{children}</PortalFrame>;
}

export function AdminLayout(props: LayoutProps) {
  return <RoleLayout {...props} role="ADMIN"/>;
}

export function FacultyLayout(props: LayoutProps) {
  return <RoleLayout {...props} role="FACULTY"/>;
}

export function StudentLayout(props: LayoutProps) {
  return <RoleLayout {...props} role="STUDENT"/>;
}

export async function DashboardLayout({
  title,
  children,
  roles,
}: {
  title: string;
  children: React.ReactNode;
  roles?: PortalRole[];
}) {
  const context = await getAuthContext();
  if (!context) redirect("/login");
  if (roles && !roles.includes(context.role)) redirect("/unauthorized");
  const [notifications, unreadCount, activeYear, institutionSetting] = await Promise.all([
    prisma.notification.findMany({ where: { recipientId: context.user.id }, orderBy: { createdAt: "desc" }, take: 8 }),
    prisma.notification.count({ where: { recipientId: context.user.id, readAt: null } }),
    prisma.academicYear.findFirst({ where: { active: true }, include: { semesters: { where: { active: true }, take: 1 } } }),
    prisma.institutionSetting.findUnique({ where: { key: "institutionName" } }),
  ]);
  const academicYear = activeYear?.label ?? "Not configured";
  const semester = activeYear?.semesters[0]?.name ?? "No active semester";
  const layoutProps: LayoutProps = {
    title,
    children,
    context,
    institutionName: institutionSetting?.value ?? "EduManage Campus Portal",
    academicYear,
    semester,
    unreadCount,
    notifications: notifications.map((notice) => ({
      ...notice,
      readAt: notice.readAt?.toISOString() ?? null,
      createdAt: notice.createdAt.toISOString(),
    })),
  };
  if (context.role === "ADMIN") return <AdminLayout {...layoutProps}/>;
  if (context.role === "FACULTY") return <FacultyLayout {...layoutProps}/>;
  return <StudentLayout {...layoutProps}/>;
}
