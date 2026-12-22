import Link from "next/link";
import { Plus, Users } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { DashboardLayout } from "../dashboard-layout";
import { deleteCourse } from "../actions";
import { DeleteButton } from "@/components/delete-button";

export const instant = false;

export default async function CoursesPage() {
  const courses = await prisma.course.findMany({ include: { teacher: { include: { user: true } }, students: true }, orderBy: { code: "asc" } });
  return <DashboardLayout title="Courses" roles={["ADMIN"]}><div className="mb-5 flex items-center justify-between"><div><h2 className="text-xl font-bold">Course Catalog</h2><p className="mt-1 text-sm text-slate-500">{courses.length} courses</p></div><Link href="/courses/add" className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white"><Plus size={17}/> Add Course</Link></div><div className="rounded-xl border border-slate-200 bg-white shadow-sm"><table className="w-full text-left"><thead><tr className="border-b border-slate-100 text-xs uppercase text-slate-400"><th className="px-5 py-3">Course</th><th className="py-3">Department</th><th className="py-3">Instructor</th><th className="py-3">Credits</th><th className="py-3">Students</th><th className="px-5 py-3 text-right">Actions</th></tr></thead><tbody>{courses.map(course => <tr key={course.id} className="border-b border-slate-50 last:border-0"><td className="px-5 py-4"><div className="font-semibold text-slate-900">{course.name}</div><div className="mt-1 text-xs text-slate-400">{course.code}</div></td><td className="text-sm text-slate-600">{course.department}</td><td className="text-sm text-slate-600">{course.teacher?.user.name ?? "Unassigned"}</td><td className="text-sm text-slate-600">{course.credits}</td><td><span className="flex items-center gap-1.5 text-sm text-slate-600"><Users size={15}/>{course.students.length}</span></td><td className="px-5"><div className="flex justify-end gap-3"><Link href={`/courses/${course.id}/edit`} className="text-sm font-semibold text-blue-600">Edit</Link><DeleteButton action={deleteCourse.bind(null, course.id)}/></div></td></tr>)}</tbody></table></div></DashboardLayout>;
}
