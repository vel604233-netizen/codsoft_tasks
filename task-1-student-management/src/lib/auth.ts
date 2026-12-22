import { createHash, randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { Role, type StudentProfile, type TeacherProfile } from "@prisma/client";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";

export const SESSION_COOKIE = "edumanage_session";
export type PortalRole = "ADMIN" | "FACULTY" | "STUDENT";
export type CredentialResult =
  | { ok: true; user: { id: string; email: string; name: string; role: Role } }
  | { ok: false; reason: "INVALID" | "INACTIVE" | "PENDING" | "REJECTED" | "PROFILE" };

export type AuthContext = {
  role: Role;
  user: {
    id: string;
    email: string;
    name: string;
    role: Role;
    active: boolean;
    student: StudentProfile | null;
    teacher: TeacherProfile | null;
  };
  student: StudentProfile | null;
  teacher: TeacherProfile | null;
};

function tokenDigest(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export async function verifyCredentials(identifier: string, password: string): Promise<CredentialResult> {
  let user = await prisma.user.findUnique({
    where: { email: identifier.toLowerCase() },
    include: { student: true, teacher: true },
  });
  if (!user) {
    const student = await prisma.studentProfile.findUnique({
      where: { studentId: identifier.toUpperCase() },
      include: { user: { include: { student: true, teacher: true } } },
    });
    user = student?.user ?? null;
  }
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) return { ok: false, reason: "INVALID" };
  if (user.approvalStatus === "PENDING") return { ok: false, reason: "PENDING" };
  if (user.approvalStatus === "REJECTED") return { ok: false, reason: "REJECTED" };
  if (!user.active) return { ok: false, reason: "INACTIVE" };
  if ((user.role === Role.STUDENT && !user.student) || (user.role === Role.FACULTY && !user.teacher)) {
    return { ok: false, reason: "PROFILE" };
  }
  return { ok: true, user: { id: user.id, email: user.email, name: user.name, role: user.role } };
}

export async function createSession(userId: string, rememberMe: boolean) {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + (rememberMe ? 168 : 12) * 60 * 60 * 1000);
  await prisma.session.create({ data: { userId, tokenHash: tokenDigest(token), expiresAt } });
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    ...(rememberMe ? { expires: expiresAt } : {}),
  });
}

export async function deleteCurrentSession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (token) await prisma.session.deleteMany({ where: { tokenHash: tokenDigest(token) } });
  cookieStore.delete(SESSION_COOKIE);
}

export async function getAuthContext(): Promise<AuthContext | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const session = await prisma.session.findUnique({
    where: { tokenHash: tokenDigest(token) },
    include: {
      user: {
        select: { id: true, email: true, name: true, role: true, active: true, approvalStatus: true, student: true, teacher: true },
      },
    },
  });
  if (!session) return null;
  if (session.expiresAt <= new Date() || !session.user.active) {
    await prisma.session.delete({ where: { id: session.id } });
    return null;
  }
  const { user } = session;
  return { user, role: user.role, student: user.student, teacher: user.teacher };
}

export async function requireRole(...allowed: PortalRole[]) {
  const context = await getAuthContext();
  if (!context) redirect("/login");
  if (!allowed.includes(context.user.role as PortalRole)) redirect("/unauthorized");
  return context;
}

export async function requireActionRole(...allowed: PortalRole[]) {
  const context = await getAuthContext();
  if (!context) throw new Error("Authentication required.");
  if (!allowed.includes(context.user.role as PortalRole)) throw new Error("You do not have permission to perform this action.");
  return context;
}

export function roleHome(role: Role) {
  if (role === Role.ADMIN) return "/admin/dashboard";
  if (role === Role.FACULTY) return "/faculty/dashboard";
  return "/student/dashboard";
}
