import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { DashboardLayout } from "../../../dashboard-layout";
import { updateTeacher } from "../../../actions";

export const instant = false;

export default async function EditTeacherPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const teacher = await prisma.teacherProfile.findUnique({ where: { id }, include: { user: true } }); if (!teacher) notFound();
  const action = updateTeacher.bind(null, id); const input = "mt-1 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm";
  return <DashboardLayout title="Edit Teacher" roles={["ADMIN"]}><div className="mx-auto max-w-3xl"><Link href="/teachers" className="mb-4 flex items-center gap-2 text-sm font-semibold text-slate-500"><ArrowLeft size={16}/> Back</Link><div className="rounded-xl border border-slate-200 bg-white p-6"><form action={action} className="grid gap-5 sm:grid-cols-2"><label className="text-sm font-semibold">Full name<input name="name" required defaultValue={teacher.user.name} className={input}/></label><label className="text-sm font-semibold">Email<input name="email" type="email" required defaultValue={teacher.user.email} className={input}/></label><label className="text-sm font-semibold">Phone<input name="phone" required defaultValue={teacher.phone} className={input}/></label><label className="text-sm font-semibold">Department<input name="department" required defaultValue={teacher.department} className={input}/></label><label className="text-sm font-semibold sm:col-span-2">Specialization<input name="specialization" required defaultValue={teacher.specialization} className={input}/></label><div className="flex justify-end sm:col-span-2"><button className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white">Save Changes</button></div></form></div></div></DashboardLayout>;
}
