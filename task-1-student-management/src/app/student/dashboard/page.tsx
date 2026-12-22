import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { DashboardLayout } from "@/app/dashboard-layout";
import { attendancePercentage } from "@/lib/academic";

export const instant = false;

export default async function StudentDashboardPage() {
  const context = await requireRole("STUDENT");
  if (!context.student) throw new Error("Student profile is not configured for this account.");
  const student = context.student;
  const [enrollments, attendance, exams, scores, invoices, nextClasses] = await Promise.all([
    prisma.studentCourse.findMany({ where: { studentId: student.id }, include: { course: true } }),
    prisma.attendance.findMany({ where: { studentId: student.id }, select: { present: true } }),
    prisma.examination.findMany({ where: { published: true, course: { students: { some: { studentId: student.id } } }, examDate: { gte: new Date() } }, include: { course: true }, orderBy: { examDate: "asc" }, take: 4 }),
    prisma.examScore.findMany({ where: { studentId: student.id, published: true }, include: { course: true }, orderBy: { createdAt: "desc" }, take: 4 }),
    prisma.feeInvoice.findMany({ where: { studentId: student.id } }),
    prisma.timetableEntry.findMany({ where: { course: { students: { some: { studentId: student.id } } } }, include: { course: true, teacher: { include: { user: true } } }, orderBy: [{ dayOfWeek: "asc" }, { startsAt: "asc" }], take: 5 }),
  ]);
  const pct = attendancePercentage(attendance.filter((item) => item.present).length, attendance.length);
  const balance = invoices.reduce((sum, invoice) => sum + invoice.totalFee - invoice.amountPaid, 0);
  const dayNames = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

  return <DashboardLayout title="Student Overview" roles={["STUDENT"]}>
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3 border-b border-slate-300 pb-4"><div><div className="text-xs font-medium uppercase tracking-wide text-slate-500">Student workspace · {student.department}</div><h2 className="mt-1 text-xl font-semibold text-[#202B3C]">Academic overview</h2><p className="mt-1 text-sm text-slate-600">{student.studentId} · Year {student.year}</p></div><Link href="/student/profile" className="border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-[#315B85]">View profile</Link></div>
    <section className="grid gap-3 border-y border-slate-200 bg-white py-3 sm:grid-cols-2 lg:grid-cols-4">
      <Metric label="Courses" value={enrollments.length}/>
      <Metric label="Attendance" value={`${pct.toFixed(1)}%`} note={pct < 75 ? "Below 75% threshold" : "Requirement met"}/>
      <Metric label="Upcoming exams" value={exams.length}/>
      <Metric label="Fee balance" value={`$${balance.toLocaleString("en-US", { maximumFractionDigits: 2 })}`}/>
    </section>
    <div className="mt-5 grid gap-5 xl:grid-cols-2">
      <section className="border border-slate-200 bg-white"><div className="border-b border-slate-200 px-4 py-3"><h3 className="text-sm font-semibold">Upcoming examinations</h3></div>{exams.map((exam) => <div key={exam.id} className="border-b border-slate-100 px-4 py-3 last:border-0"><div className="text-sm font-medium">{exam.course.code} · {exam.title}</div><div className="mt-1 text-xs text-slate-500">{exam.examDate.toLocaleDateString()} · {exam.session}</div></div>)}{!exams.length && <p className="px-4 py-6 text-sm text-slate-500">No examinations have been published for your courses.</p>}</section>
      <section className="border border-slate-200 bg-white"><div className="border-b border-slate-200 px-4 py-3"><h3 className="text-sm font-semibold">Recent published results</h3></div>{scores.map((score) => <div key={score.id} className="flex justify-between gap-3 border-b border-slate-100 px-4 py-3 last:border-0"><div><div className="text-sm font-medium">{score.course.code} · {score.course.name}</div><div className="text-xs text-slate-500">{score.examName}</div></div><span className="text-sm font-semibold tabular-nums">{score.obtained}/{score.maxMarks}</span></div>)}{!scores.length && <p className="px-4 py-6 text-sm text-slate-500">No results have been published.</p>}</section>
    </div>
    <section className="mt-5 border border-slate-200 bg-white"><div className="border-b border-slate-200 px-4 py-3"><h3 className="text-sm font-semibold">My timetable</h3></div>{nextClasses.map((entry) => <div key={entry.id} className="grid grid-cols-[100px_1fr] gap-3 border-b border-slate-100 px-4 py-3 last:border-0"><span className="text-xs font-medium text-slate-600">{dayNames[entry.dayOfWeek]} · {entry.startsAt}</span><div><div className="text-sm font-medium">{entry.course.code} · {entry.course.name}</div><div className="text-xs text-slate-500">{entry.classroom} · {entry.teacher.user.name}</div></div></div>)}{!nextClasses.length && <p className="px-4 py-6 text-sm text-slate-500">No timetable entries are available for your courses.</p>}</section>
  </DashboardLayout>;
}

function Metric({ label, value, note }: { label: string; value: string | number; note?: string }) {
  return <div className="border-l-2 border-slate-300 px-4 py-2"><div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">{label}</div><div className="mt-1 text-2xl font-semibold tabular-nums text-[#202B3C]">{value}</div>{note && <div className="mt-0.5 text-xs text-slate-500">{note}</div>}</div>;
}
