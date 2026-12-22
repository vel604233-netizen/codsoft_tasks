import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { DashboardLayout } from "@/app/dashboard-layout";
import { attendancePercentage } from "@/lib/academic";

export const instant = false;

export default async function FacultyDashboardPage() {
  const context = await requireRole("FACULTY");
  if (!context.teacher) throw new Error("Faculty profile is not configured for this account.");
  const courses = await prisma.course.findMany({
    where: { teacherId: context.teacher.id },
    include: { students: true },
    orderBy: { code: "asc" },
  });
  const courseIds = courses.map((course) => course.id);
  const weekday = new Date().getDay();
  const [classes, exams, scores, attendance] = await Promise.all([
    prisma.timetableEntry.findMany({ where: { teacherId: context.teacher.id, dayOfWeek: weekday }, include: { course: true }, orderBy: { startsAt: "asc" } }),
    prisma.examination.findMany({ where: { courseId: { in: courseIds }, published: true, examDate: { gte: new Date() } }, include: { course: true }, orderBy: { examDate: "asc" }, take: 4 }),
    prisma.examScore.count({ where: { courseId: { in: courseIds }, published: false } }),
    prisma.attendance.findMany({ where: { courseId: { in: courseIds } }, select: { present: true } }),
  ]);
  const courseCount = courses.length;
  const studentCount = courses.reduce((sum, course) => sum + course.students.length, 0);
  const attendancePct = attendancePercentage(attendance.filter((entry) => entry.present).length, attendance.length);
  const day = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][weekday];

  return <DashboardLayout title="Faculty Overview" roles={["FACULTY"]}>
    <div className="mb-5 border-b border-slate-300 pb-4"><div className="text-xs font-medium uppercase tracking-wide text-slate-500">Faculty workspace · {context.teacher.department}</div><h2 className="mt-1 text-xl font-semibold text-[#202B3C]">Good day, {context.user.name}</h2><p className="mt-1 text-sm text-slate-600">{context.teacher.specialization}</p></div>
    <section className="grid gap-3 border-y border-slate-200 bg-white py-3 sm:grid-cols-2 lg:grid-cols-4">
      <Metric label="Assigned courses" value={courseCount}/>
      <Metric label="Enrolled students" value={studentCount}/>
      <Metric label="Attendance" value={`${attendancePct.toFixed(1)}%`}/>
      <Metric label="Marks awaiting review" value={scores}/>
    </section>
    <div className="mt-5 grid gap-5 xl:grid-cols-[1.2fr_1fr]">
      <section className="border border-slate-200 bg-white"><div className="border-b border-slate-200 px-4 py-3"><h3 className="text-sm font-semibold">Today’s classes · {day}</h3></div>{classes.map((entry) => <div key={entry.id} className="grid grid-cols-[110px_1fr_auto] gap-3 border-b border-slate-100 px-4 py-3 last:border-0"><span className="text-sm font-medium tabular-nums">{entry.startsAt}–{entry.endsAt}</span><div><div className="text-sm font-medium">{entry.course.code} · {entry.course.name}</div><div className="text-xs text-slate-500">{entry.classroom}</div></div><Link href="/faculty/attendance" className="self-center text-xs font-semibold text-[#315B85]">Attendance</Link></div>)}{!classes.length && <p className="px-4 py-7 text-sm text-slate-500">No classes are scheduled for today.</p>}</section>
      <section className="border border-slate-200 bg-white"><div className="border-b border-slate-200 px-4 py-3"><h3 className="text-sm font-semibold">Upcoming examinations</h3></div>{exams.map((exam) => <div key={exam.id} className="flex justify-between gap-3 border-b border-slate-100 px-4 py-3 last:border-0"><div><div className="text-sm font-medium">{exam.course.code} · {exam.title}</div><div className="text-xs text-slate-500">{exam.examDate.toLocaleDateString()} · {exam.session}</div></div><span className="text-xs text-slate-600">{exam.maxMarks} marks</span></div>)}{!exams.length && <p className="px-4 py-7 text-sm text-slate-500">No upcoming examination schedule for assigned courses.</p>}</section>
    </div>
    <div className="mt-5 border border-slate-200 bg-white"><div className="border-b border-slate-200 px-4 py-3 text-sm font-semibold">Assigned courses</div><div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead className="bg-slate-50 text-[11px] uppercase text-slate-500"><tr><th className="px-4 py-2.5">Course</th><th className="px-4 py-2.5">Department</th><th className="px-4 py-2.5">Enrolled</th></tr></thead><tbody>{courses.map((course) => <tr key={course.id} className="border-t border-slate-100"><td className="px-4 py-2.5">{course.code} · {course.name}</td><td className="px-4 py-2.5">{course.department}</td><td className="px-4 py-2.5 tabular-nums">{course.students.length}</td></tr>)}</tbody></table>{!courses.length && <p className="px-4 py-6 text-sm text-slate-500">No courses are assigned to your faculty account.</p>}</div></div>
  </DashboardLayout>;
}

function Metric({ label, value }: { label: string; value: string | number }) {
  return <div className="border-l-2 border-slate-300 px-4 py-2"><div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">{label}</div><div className="mt-1 text-2xl font-semibold tabular-nums text-[#202B3C]">{value}</div></div>;
}
