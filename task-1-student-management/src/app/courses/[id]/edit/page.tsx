import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { DashboardLayout } from "../../../dashboard-layout";
import { updateCourse } from "../../../actions";

export const instant = false;

export default async function EditCoursePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [course, teachers] = await Promise.all([prisma.course.findUnique({ where: { id } }), prisma.teacherProfile.findMany({ include: { user: true } })]); if (!course) notFound();
  const action = updateCourse.bind(null, id); const input = "mt-1 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm";
  return <DashboardLayout title="Edit Course" roles={["ADMIN"]}><div className="mx-auto max-w-3xl rounded-xl border border-slate-200 bg-white p-6"><form action={action} className="grid gap-5 sm:grid-cols-2"><label className="text-sm font-semibold">Course code<input name="code" required defaultValue={course.code} className={input}/></label><label className="text-sm font-semibold">Course name<input name="name" required defaultValue={course.name} className={input}/></label><label className="text-sm font-semibold">Department<input name="department" required defaultValue={course.department} className={input}/></label><label className="text-sm font-semibold">Credits<select name="credits" defaultValue={course.credits} className={input}>{[1,2,3,4,5].map(n => <option key={n} value={n}>{n}</option>)}</select></label><label className="text-sm font-semibold sm:col-span-2">Teacher<select name="teacherId" defaultValue={course.teacherId ?? ""} className={input}><option value="">Unassigned</option>{teachers.map(t => <option key={t.id} value={t.id}>{t.user.name}</option>)}</select></label><div className="flex justify-end gap-3 sm:col-span-2"><Link href="/courses" className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600">Cancel</Link><button className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white">Save Changes</button></div></form></div></DashboardLayout>;
}
