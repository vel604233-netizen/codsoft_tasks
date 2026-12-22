import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { DashboardLayout } from "../../../dashboard-layout";
import { updateStudent } from "../../../actions";

export const instant = false;
export default async function EditStudentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [student, programmes, courses, enrollments] = await Promise.all([
    prisma.studentProfile.findUnique({ where: { id }, include: { user: true } }),
    prisma.programme.findMany({ include: { department: true }, orderBy: { code: "asc" } }),
    prisma.course.findMany({ orderBy: { code: "asc" } }),
    prisma.studentCourse.findMany({ where: { studentId: id }, select: { courseId: true } }),
  ]);
  if (!student) notFound();
  const selectedCourses = new Set(enrollments.map(item => item.courseId));
  const action = updateStudent.bind(null, id);
  const input = "mt-1 h-10 w-full border border-slate-300 px-3 text-sm focus:outline-2 focus:outline-[#315B85]";
  return <DashboardLayout title="Edit Student Record" roles={["ADMIN"]}><div className="mx-auto max-w-4xl"><Link href={`/students/${id}`} className="mb-4 inline-flex items-center gap-2 text-sm text-slate-600"><ArrowLeft size={15}/> Student record</Link><section className="border border-slate-200 bg-white"><div className="border-b border-slate-200 px-5 py-4"><h2 className="text-lg font-semibold">Update student details</h2></div><form action={action} className="grid gap-x-5 gap-y-4 p-5 sm:grid-cols-2"><label className="text-xs font-semibold">Full name<input name="name" required defaultValue={student.user.name} className={input}/></label><label className="text-xs font-semibold">Register number<input name="studentId" required defaultValue={student.studentId} className={input}/></label><label className="text-xs font-semibold">Email<input name="email" type="email" required defaultValue={student.user.email} className={input}/></label><label className="text-xs font-semibold">Phone<input name="phone" required defaultValue={student.phone} className={input}/></label><label className="text-xs font-semibold">Programme<select name="programmeId" defaultValue={student.programmeId ?? ""} className={input}><option value="">Not assigned</option>{programmes.map(programme => <option key={programme.id} value={programme.id}>{programme.code} · {programme.name}</option>)}</select></label><label className="text-xs font-semibold">Department<input name="department" required defaultValue={student.department} className={input}/></label><label className="text-xs font-semibold">Year<select name="year" defaultValue={student.year} className={input}>{[1,2,3,4,5].map(year => <option key={year} value={year}>Year {year}</option>)}</select></label><label className="text-xs font-semibold">Enrollment date<input name="enrollmentDate" type="date" required defaultValue={student.enrollmentDate.toISOString().slice(0,10)} className={input}/></label><input type="hidden" name="courseIds" value=""/><fieldset className="sm:col-span-2"><legend className="text-xs font-semibold">Course enrolment</legend><div className="mt-2 grid gap-2 border border-slate-200 p-3 sm:grid-cols-2">{courses.map(course => <label key={course.id} className="flex items-start gap-2 text-xs"><input type="checkbox" name="courseIds" value={course.id} defaultChecked={selectedCourses.has(course.id)} className="mt-0.5 accent-[#183153]"/><span><b>{course.code}</b> · {course.name}</span></label>)}</div></fieldset><div className="flex justify-end gap-2 border-t border-slate-200 pt-4 sm:col-span-2"><Link href={`/students/${id}`} className="border border-slate-300 px-4 py-2 text-sm">Cancel</Link><button className="bg-[#183153] px-5 py-2 text-sm font-medium text-white">Save student record</button></div></form></section></div></DashboardLayout>;
}
