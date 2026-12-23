"use server";

import { randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { hashToken, SESSION_COOKIE, sessionExpiry } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const credentials = z.object({
  email: z.string().email().max(254),
  password: z.string().min(1).max(128),
});

function roleDestination(role: string) {
  if (role === "ADMIN" || role === "KITCHEN" || role === "CASHIER") return `/${role.toLowerCase()}`;
  return "/customer";
}

async function setSession(userId: string) {
  const token = randomBytes(32).toString("hex");
  const expiresAt = sessionExpiry();
  await prisma.session.create({ data: { tokenHash: hashToken(token), userId, expiresAt } });
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

export async function signIn(formData: FormData) {
  const parsed = credentials.safeParse({
    email: String(formData.get("email") ?? "").trim().toLowerCase(),
    password: String(formData.get("password") ?? ""),
  });
  if (!parsed.success) redirect("/login?error=1");

  const user = await prisma.user.findUnique({ where: { email: parsed.data.email } });
  if (!user || !user.active || !(await bcrypt.compare(parsed.data.password, user.passwordHash))) {
    redirect("/login?error=1");
  }
  await setSession(user.id);
  const next = String(formData.get("next") ?? "");
  if (next.startsWith("/") && !next.startsWith("//")) redirect(next);
  redirect(roleDestination(user.role));
}

export async function signUp(formData: FormData) {
  const parsed = z.object({
    name: z.string().trim().min(2).max(80),
    email: z.string().trim().email().max(254),
    password: z.string().min(10).max(128),
  }).safeParse({
    name: String(formData.get("name") ?? ""),
    email: String(formData.get("email") ?? "").toLowerCase(),
    password: String(formData.get("password") ?? ""),
  });
  if (!parsed.success) redirect("/register?error=invalid");
  const existing = await prisma.user.findUnique({ where: { email: parsed.data.email } });
  if (existing) redirect("/register?error=exists");
  const user = await prisma.user.create({
    data: {
      name: parsed.data.name,
      email: parsed.data.email,
      passwordHash: await bcrypt.hash(parsed.data.password, 12),
      role: "CUSTOMER",
    },
  });
  await setSession(user.id);
  redirect("/customer");
}

export async function signOut() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (token) {
    await prisma.session.deleteMany({ where: { tokenHash: hashToken(token) } });
  }
  cookieStore.delete(SESSION_COOKIE);
  redirect("/");
}
