import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { DashboardLayout } from "../../dashboard-layout";
import { createCourse } from "../../actions";

export const instant = false;

export default async function AddCoursePage() {
  const teachers = await prisma.teacherProfile.findMany({ include: { user: true } });
  const input = "mt-1 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm";
  return <DashboardLayout title="Add Course" roles={["ADMIN"]}><div className="mx-auto max-w-3xl rounded-xl border border-slate-200 bg-white p-6"><h2 className="mb-6 text-lg font-bold">Course Information</h2><form action={createCourse} className="grid gap-5 sm:grid-cols-2"><label className="text-sm font-semibold">Course code<input name="code" required placeholder="CS401" className={input}/></label><label className="text-sm font-semibold">Course name<input name="name" required placeholder="Machine Learning" className={input}/></label><label className="text-sm font-semibold">Department<input name="department" required className={input}/></label><label className="text-sm font-semibold">Credits<select name="credits" className={input}><option value="1">1</option><option value="2">2</option><option value="3">3</option><option value="4">4</option></select></label><label className="text-sm font-semibold sm:col-span-2">Teacher<select name="teacherId" className={input}><option value="">Unassigned</option>{teachers.map(t => <option key={t.id} value={t.id}>{t.user.name}</option>)}</select></label><div className="flex justify-end gap-3 sm:col-span-2"><Link href="/courses" className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600">Cancel</Link><button className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white">Save Course</button></div></form></div></DashboardLayout>;
}
