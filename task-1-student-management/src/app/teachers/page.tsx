import Link from "next/link";
import { Plus } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { DashboardLayout } from "../dashboard-layout";
import { deleteTeacher } from "../actions";
import { DeleteButton } from "@/components/delete-button";

export const instant = false;

export default async function TeachersPage() {
  const teachers = await prisma.teacherProfile.findMany({ include: { user: true, courses: true }, orderBy: { createdAt: "desc" } });
  return <DashboardLayout title="Teachers" roles={["ADMIN"]}><div className="mb-5 flex items-center justify-between"><div><h2 className="text-xl font-bold">Faculty Directory</h2><p className="mt-1 text-sm text-slate-500">{teachers.length} teachers</p></div><Link href="/teachers/add" className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white"><Plus size={17}/> Add Teacher</Link></div><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{teachers.map((teacher) => <div key={teacher.id} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex items-start gap-4"><div className="flex h-12 w-12 items-center justify-center rounded-full bg-violet-100 font-bold text-violet-700">{teacher.user.name.split(" ").map(n => n[0]).join("")}</div><div className="min-w-0"><div className="font-bold text-slate-900">{teacher.user.name}</div><div className="mt-1 text-xs text-slate-500">{teacher.specialization}</div><div className="mt-2 text-sm text-slate-600">{teacher.department}</div></div></div><div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4"><span className="text-xs text-slate-400">{teacher.courses.length} courses</span><div className="flex gap-3"><Link href={`/teachers/${teacher.id}/edit`} className="text-sm font-semibold text-blue-600">Edit</Link><DeleteButton action={deleteTeacher.bind(null, teacher.id)} /></div></div></div>)}</div></DashboardLayout>;
}
