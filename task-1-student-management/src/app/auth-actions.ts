"use server";

import bcrypt from "bcryptjs";
import { Prisma, Role, AccountStatus } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { createSession, deleteCurrentSession, requireActionRole, roleHome, verifyCredentials } from "@/lib/auth";

export type LoginState = { error?: string };
export type RegistrationState = { error?: string; success?: string };

const loginSchema = z.object({
  identifier: z.string().trim().min(2).max(254),
  password: z.string().min(1).max(200),
  rememberMe: z.boolean(),
});

export async function loginAction(_previous: LoginState, formData: FormData): Promise<LoginState> {
  const parsed = loginSchema.safeParse({
    identifier: formData.get("identifier"),
    password: formData.get("password"),
    rememberMe: formData.get("rememberMe") === "on",
  });
  if (!parsed.success) return { error: "Enter your email or register number and password." };

  const credentials = await verifyCredentials(parsed.data.identifier, parsed.data.password);
  if (!credentials.ok && credentials.reason === "INVALID") return { error: "The email/register number or password is incorrect." };
  if (!credentials.ok && credentials.reason === "INACTIVE") return { error: "This account is inactive. Contact the institution administrator." };
  if (!credentials.ok && credentials.reason === "PENDING") return { error: "Your registration is awaiting administrator approval." };
  if (!credentials.ok && credentials.reason === "REJECTED") return { error: "Your registration was not approved. Contact the institution administrator." };
  if (!credentials.ok) return { error: "This account is missing its academic profile. Contact the institution administrator." };

  await deleteCurrentSession();
  await createSession(credentials.user.id, parsed.data.rememberMe);
  redirect(roleHome(credentials.user.role));
}

export async function logoutAction() {
  await deleteCurrentSession();
  redirect("/login");
}

export async function registerAction(_previous: RegistrationState, formData: FormData): Promise<RegistrationState> {
  const parsedRole = z.enum(["STUDENT", "FACULTY"]).safeParse(formData.get("role"));
  if (!parsedRole.success) return { error: "Select either Student or Faculty registration." };
  const common = z.object({
    name: z.string().trim().min(2).max(100),
    email: z.email().transform((value) => value.trim().toLowerCase()),
    password: z.string().min(12).max(200),
    confirmPassword: z.string().min(1).max(200),
    phone: z.string().trim().min(7).max(30),
    department: z.string().trim().min(2).max(100),
  }).safeParse(Object.fromEntries(formData));
  if (!common.success) return { error: "Complete all required fields. Passwords must contain at least 12 characters." };
  if (common.data.password !== common.data.confirmPassword) return { error: "The passwords do not match." };
  if (await prisma.user.findUnique({ where: { email: common.data.email }, select: { id: true } })) {
    return { error: "An account with this email already exists." };
  }

  try {
    if (parsedRole.data === "STUDENT") {
      const studentFields = z.object({
        studentId: z.string().trim().min(3).max(30),
        year: z.coerce.number().int().min(1).max(5),
      }).safeParse(Object.fromEntries(formData));
      if (!studentFields.success) return { error: "Enter a valid register number and academic year." };
      if (await prisma.studentProfile.findUnique({ where: { studentId: studentFields.data.studentId }, select: { id: true } })) {
        return { error: "That register number is already registered." };
      }
      const passwordHash = await bcrypt.hash(common.data.password, 12);
      await prisma.studentProfile.create({
        data: {
          studentId: studentFields.data.studentId,
          phone: common.data.phone,
          department: common.data.department,
          year: studentFields.data.year,
          enrollmentDate: new Date(),
          user: {
            create: {
              name: common.data.name,
              email: common.data.email,
              passwordHash,
              role: Role.STUDENT,
              active: false,
              approvalStatus: AccountStatus.PENDING,
            },
          },
        },
      });
    } else {
      const facultyFields = z.object({ specialization: z.string().trim().min(2).max(100) }).safeParse(Object.fromEntries(formData));
      if (!facultyFields.success) return { error: "Enter your faculty specialization." };
      const passwordHash = await bcrypt.hash(common.data.password, 12);
      await prisma.teacherProfile.create({
        data: {
          phone: common.data.phone,
          department: common.data.department,
          specialization: facultyFields.data.specialization,
          user: {
            create: {
              name: common.data.name,
              email: common.data.email,
              passwordHash,
              role: Role.FACULTY,
              active: false,
              approvalStatus: AccountStatus.PENDING,
            },
          },
        },
      });
    }
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { error: "That email or register number is already registered." };
    }
    throw error;
  }
  return { success: "Registration submitted. Your portal account will be available after administrator approval." };
}

export async function reviewAccountRegistration(formData: FormData) {
  await requireActionRole("ADMIN");
  const data = z.object({
    userId: z.string().min(1),
    decision: z.enum(["APPROVE", "REJECT"]),
  }).parse(Object.fromEntries(formData));
  const nextStatus = data.decision === "APPROVE" ? AccountStatus.ACTIVE : AccountStatus.REJECTED;
  const result = await prisma.user.updateMany({
    where: { id: data.userId, role: { in: [Role.STUDENT, Role.FACULTY] }, approvalStatus: AccountStatus.PENDING, active: false },
    data: { approvalStatus: nextStatus, active: data.decision === "APPROVE" },
  });
  if (!result.count) throw new Error("This registration has already been reviewed or no longer exists.");
  if (data.decision === "APPROVE") {
    const user = await prisma.user.findUniqueOrThrow({ where: { id: data.userId }, select: { id: true } });
    await prisma.notification.create({
      data: {
        recipientId: user.id,
        category: "ACCOUNT",
        title: "Portal registration approved",
        message: "Your EduManage portal account has been approved. You can now sign in.",
        href: "/",
        dedupeKey: `account-approved:${user.id}`,
      },
    });
  }
  revalidatePath("/admin/account-approvals");
  revalidatePath("/admin/dashboard");
}

export async function passwordResetRequest(previous: LoginState, formData: FormData): Promise<LoginState> {
  void previous;
  const parsed = z.object({ email: z.email() }).safeParse({ email: formData.get("email") });
  if (!parsed.success) return { error: "Enter a valid institutional email address." };
  return { error: "Password reset email is not configured in this local demonstration. Contact your portal administrator." };
}
