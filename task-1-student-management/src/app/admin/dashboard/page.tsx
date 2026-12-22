import Link from "next/link";
import { ArrowRight, CalendarDays, CircleAlert, CreditCard, Users } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { DashboardLayout } from "@/app/dashboard-layout";
import { attendancePercentage } from "@/lib/academic";

export const instant = false;

const money = (amount: number) => `$${amount.toLocaleString("en-US", { maximumFractionDigits: 0 })}`;

function Metric({ label, value, note, emphasis = false }: { label: string; value: string | number; note?: string; emphasis?: boolean }) {
  return <div className={`border-l-2 px-4 py-2 ${emphasis ? "border-[#315B85]" : "border-slate-300"}`}><div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">{label}</div><div className="mt-1 text-[25px] font-semibold leading-8 tabular-nums text-[#202B3C]">{value}</div>{note && <div className="mt-0.5 text-xs text-slate-500">{note}</div>}</div>;
}

export default async function Home() {
  const context = await requireRole("ADMIN");
  const activePeriod = await prisma.academicYear.findFirst({ where: { active: true }, include: { semesters: { where: { active: true }, take: 1 } } });
  const periodLabel = `${activePeriod?.label ?? "Academic year not configured"}${activePeriod?.semesters[0] ? ` / ${activePeriod.semesters[0].name}` : ""}`;
  if (context.role === "STUDENT" && context.student) {
    const [enrollments, attendance, exams, scores, invoices] = await Promise.all([
      prisma.studentCourse.findMany({ where: { studentId: context.student.id }, include: { course: true } }),
      prisma.attendance.findMany({ where: { studentId: context.student.id }, include: { course: true } }),
      prisma.examination.findMany({ where: { published: true, course: { students: { some: { studentId: context.student.id } } }, examDate: { gte: new Date() } }, include: { course: true }, orderBy: { examDate: "asc" }, take: 4 }),
      prisma.examScore.findMany({ where: { studentId: context.student.id, published: true }, include: { course: true }, orderBy: { createdAt: "desc" }, take: 4 }),
      prisma.feeInvoice.findMany({ where: { studentId: context.student.id } }),
    ]);
    const attendancePct = attendancePercentage(attendance.filter((item) => item.present).length, attendance.length);
    const due = invoices.reduce((sum, invoice) => sum + invoice.totalFee - invoice.amountPaid, 0);
    return <DashboardLayout title="Student Overview" roles={["STUDENT"]}>
      <div className="mb-5 flex flex-wrap items-end justify-between border-b border-slate-300 pb-4"><div><div className="text-xs font-medium uppercase tracking-wide text-slate-500">Student workspace · {periodLabel}</div><h2 className="mt-1 text-xl font-semibold text-[#202B3C]">Academic overview</h2><p className="mt-1 text-sm text-slate-600">{context.student.studentId} · {context.student.department} · Year {context.student.year}</p></div><Link href="/portal/profile" className="border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-[#315B85]">View profile</Link></div>
      <section className="grid gap-3 border-y border-slate-200 bg-white py-3 sm:grid-cols-2 lg:grid-cols-4">
        <Metric label="Enrolled courses" value={enrollments.length} note="Current semester"/>
        <Metric label="Attendance" value={`${attendancePct.toFixed(1)}%`} note={attendancePct < 75 ? "Below 75% requirement" : "Attendance requirement met"} emphasis={attendancePct < 75}/>
        <Metric label="Upcoming examinations" value={exams.length} note="Scheduled assessments"/>
        <Metric label="Outstanding fees" value={money(due)} note={due > 0 ? "Balance due" : "No balance due"} emphasis={due > 0}/>
      </section>
      <div className="mt-5 grid gap-5 xl:grid-cols-[1.25fr_1fr]">
        <section className="border border-slate-200 bg-white"><div className="flex items-center justify-between border-b border-slate-200 px-4 py-3"><h3 className="text-sm font-semibold">Upcoming examinations</h3><Link href="/portal/examinations" className="text-xs font-semibold text-[#315B85]">Full schedule</Link></div>
          {exams.length ? <div className="divide-y divide-slate-100">{exams.map((exam) => <div key={exam.id} className="grid grid-cols-[78px_1fr_auto] items-center gap-3 px-4 py-3"><div className="border-r border-slate-200 pr-3 text-center"><div className="text-xs font-semibold text-[#183153]">{exam.examDate.toLocaleDateString("en", { month: "short" })}</div><div className="text-lg font-semibold leading-5 tabular-nums">{exam.examDate.getDate()}</div></div><div><div className="text-sm font-medium">{exam.title}</div><div className="text-xs text-slate-500">{exam.course.code} · {exam.session}</div></div><span className="text-xs text-slate-600">{exam.maxMarks} marks</span></div>)}</div> : <p className="px-4 py-8 text-sm text-slate-500">No upcoming examinations are scheduled.</p>}
        </section>
        <section className="border border-slate-200 bg-white"><div className="flex items-center justify-between border-b border-slate-200 px-4 py-3"><h3 className="text-sm font-semibold">Published results</h3><Link href="/portal/results" className="text-xs font-semibold text-[#315B85]">View results</Link></div>
          {scores.length ? <div className="divide-y divide-slate-100">{scores.map((score) => <div key={score.id} className="flex items-center justify-between px-4 py-3"><div><div className="text-sm font-medium">{score.course.name}</div><div className="text-xs text-slate-500">{score.examName} · {score.course.code}</div></div><div className="text-right"><div className="text-sm font-semibold tabular-nums">{score.obtained}/{score.maxMarks}</div><div className="text-xs text-slate-500">{(score.obtained / score.maxMarks * 100).toFixed(1)}%</div></div></div>)}</div> : <p className="px-4 py-8 text-sm text-slate-500">No results have been published for your account.</p>}
        </section>
      </div>
      {attendancePct < 75 && <div className="mt-5 flex items-start gap-3 border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900"><CircleAlert size={17} className="mt-0.5 shrink-0"/><div><strong>Attendance shortage notice.</strong> Your overall attendance is {attendancePct.toFixed(1)}%; the institutional threshold is 75%. Review subject-wise attendance and contact your faculty adviser.</div></div>}
    </DashboardLayout>;
  }

  if (context.role === "FACULTY" && context.teacher) {
    const courses = await prisma.course.findMany({ where: { teacherId: context.teacher.id }, include: { students: true, timetableEntries: true }, orderBy: { code: "asc" } });
    const courseIds = courses.map((course) => course.id);
    const [attendance, exams, scores] = await Promise.all([
      prisma.attendance.findMany({ where: { courseId: { in: courseIds } } }),
      prisma.examination.findMany({ where: { courseId: { in: courseIds }, published: true, examDate: { gte: new Date() } }, include: { course: true }, orderBy: { examDate: "asc" }, take: 4 }),
      prisma.examScore.findMany({ where: { courseId: { in: courseIds }, published: false }, include: { course: true }, orderBy: { updatedAt: "desc" }, take: 5 }),
    ]);
    const studentsCount = courses.reduce((sum, course) => sum + course.students.length, 0);
    const attendancePct = attendancePercentage(attendance.filter((item) => item.present).length, attendance.length);
    return <DashboardLayout title="Faculty Overview" roles={["FACULTY"]}>
      <div className="mb-5 border-b border-slate-300 pb-4"><div className="text-xs font-medium uppercase tracking-wide text-slate-500">Faculty workspace · {periodLabel}</div><h2 className="mt-1 text-xl font-semibold">Academic workload</h2><p className="mt-1 text-sm text-slate-600">{context.teacher.department} · {context.teacher.specialization}</p></div>
      <section className="grid gap-3 border-y border-slate-200 bg-white py-3 sm:grid-cols-2 lg:grid-cols-4"><Metric label="Assigned courses" value={courses.length}/><Metric label="Enrolled students" value={studentsCount}/><Metric label="Attendance overview" value={`${attendancePct.toFixed(1)}%`} note="Across assigned sections"/><Metric label="Marks awaiting review" value={scores.length} note="Not published to students" emphasis={scores.length > 0}/></section>
      <div className="mt-5 grid gap-5 xl:grid-cols-[1.2fr_1fr]"><section className="border border-slate-200 bg-white"><div className="border-b border-slate-200 px-4 py-3"><h3 className="text-sm font-semibold">Assigned courses</h3></div><div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead className="bg-slate-50 text-[11px] uppercase tracking-wide text-slate-500"><tr><th className="px-4 py-2.5">Course</th><th className="px-4 py-2.5">Department</th><th className="px-4 py-2.5">Students</th><th className="px-4 py-2.5">Sessions</th></tr></thead><tbody>{courses.map((course) => <tr key={course.id} className="border-t border-slate-100"><td className="px-4 py-3"><div className="font-medium">{course.name}</div><div className="text-xs text-slate-500">{course.code}</div></td><td className="px-4 py-3 text-slate-600">{course.department}</td><td className="px-4 py-3 tabular-nums">{course.students.length}</td><td className="px-4 py-3 tabular-nums">{course.timetableEntries.length}</td></tr>)}</tbody></table></div></section>
        <section className="border border-slate-200 bg-white"><div className="border-b border-slate-200 px-4 py-3"><h3 className="text-sm font-semibold">Upcoming examinations</h3></div>{exams.length ? exams.map((exam) => <div key={exam.id} className="flex justify-between border-b border-slate-100 px-4 py-3 last:border-0"><div><div className="text-sm font-medium">{exam.course.code} · {exam.title}</div><div className="text-xs text-slate-500">{exam.examDate.toLocaleDateString()} · {exam.session}</div></div><span className="text-xs text-slate-600">{exam.maxMarks} marks</span></div>) : <p className="px-4 py-8 text-sm text-slate-500">No assigned examination schedules.</p>}</section></div>
      <div className="mt-5"><Link href="/faculty/assessment" className="inline-flex items-center gap-2 border border-[#183153] bg-[#183153] px-4 py-2.5 text-sm font-medium text-white">Continue assessment work <ArrowRight size={15}/></Link></div>
    </DashboardLayout>;
  }

  const [students, teachers, courses, attendance, invoices, departments, upcoming, pendingRequests, payments, recentStudents, recentNotices] = await Promise.all([
    prisma.studentProfile.count(),
    prisma.teacherProfile.count(),
    prisma.course.count(),
    prisma.attendance.findMany({ select: { present: true } }),
    prisma.feeInvoice.aggregate({ _sum: { totalFee: true, amountPaid: true } }),
    prisma.studentProfile.groupBy({ by: ["department"], _count: { _all: true }, orderBy: { _count: { department: "desc" } } }),
    prisma.examination.findMany({ where: { examDate: { gte: new Date() } }, include: { course: true }, orderBy: { examDate: "asc" }, take: 4 }),
    prisma.studentRequest.count({ where: { status: { in: ["SUBMITTED", "UNDER_REVIEW"] } } }),
    prisma.feePayment.findMany({ include: { invoice: { include: { student: { include: { user: true } } } } }, orderBy: { paidAt: "desc" }, take: 5 }),
    prisma.studentProfile.findMany({ take: 5, orderBy: { createdAt: "desc" }, include: { user: true, programme: true } }),
    prisma.notification.findMany({ where: { recipientId: context.user.id }, take: 4, orderBy: { createdAt: "desc" } }),
  ]);
  const attendancePct = attendancePercentage(attendance.filter((row) => row.present).length, attendance.length);
  const outstanding = (invoices._sum.totalFee ?? 0) - (invoices._sum.amountPaid ?? 0);
  return <DashboardLayout title="Institution Overview" roles={["ADMIN"]}>
    <div className="mb-4 flex flex-wrap items-end justify-between gap-3 border-b border-slate-300 pb-4"><div><div className="text-xs font-medium uppercase tracking-wide text-slate-500">Academic year {periodLabel}</div><h2 className="mt-1 text-xl font-semibold text-[#202B3C]">Institution dashboard</h2></div><div className="flex items-center gap-2 text-xs text-slate-600"><CalendarDays size={15}/>{new Date().toLocaleDateString("en", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}<Link href="/students/add" className="ml-2 border border-[#183153] bg-[#183153] px-3 py-2 text-xs font-semibold text-white">Register student</Link></div></div>
    <section className="grid grid-cols-2 divide-x divide-slate-200 border-y border-slate-200 bg-white py-3 lg:grid-cols-5"><Metric label="Students" value={students} note="Active records" emphasis/><Metric label="Faculty" value={teachers} note="Academic staff"/><Metric label="Courses" value={courses} note="Current catalogue"/><Metric label="Attendance" value={`${attendancePct.toFixed(1)}%`} note="All recorded sessions"/><Metric label="Outstanding fees" value={money(outstanding)} note="Open balance"/></section>
    <div className="mt-5 grid gap-5 xl:grid-cols-[1.2fr_1fr]">
      <section className="border border-slate-200 bg-white"><div className="flex items-center justify-between border-b border-slate-200 px-4 py-3"><h3 className="text-sm font-semibold">Department distribution</h3><Link href="/reports" className="text-xs font-semibold text-[#315B85]">View reports</Link></div><div className="divide-y divide-slate-100">{departments.map(({ department, _count }, index) => { const max = departments[0]?._count._all || 1; return <div key={department} className="grid grid-cols-[minmax(120px,1fr)_2fr_40px] items-center gap-3 px-4 py-3"><span className="text-sm text-slate-700">{department}</span><div className="h-2 bg-slate-100"><div className={`h-2 ${index === 0 ? "bg-[#183153]" : "bg-[#6d8ba9]"}`} style={{ width: `${Math.max(4, _count._all / max * 100)}%` }}/></div><span className="text-right text-sm font-semibold tabular-nums">{_count._all}</span></div>; })}{!departments.length && <p className="px-4 py-8 text-sm text-slate-500">No student records available.</p>}</div></section>
      <section className="border border-slate-200 bg-white"><div className="flex items-center justify-between border-b border-slate-200 px-4 py-3"><h3 className="text-sm font-semibold">Upcoming examinations</h3><Link href="/examinations" className="text-xs font-semibold text-[#315B85]">Manage schedule</Link></div>{upcoming.length ? upcoming.map((exam) => <div key={exam.id} className="grid grid-cols-[58px_1fr_auto] items-center gap-3 border-b border-slate-100 px-4 py-3 last:border-0"><div className="text-center"><div className="text-[10px] font-semibold uppercase text-slate-500">{exam.examDate.toLocaleDateString("en", { month: "short" })}</div><div className="text-lg font-semibold tabular-nums">{exam.examDate.getDate()}</div></div><div><div className="text-sm font-medium">{exam.course.code} · {exam.title}</div><div className="text-xs text-slate-500">{exam.course.name} · {exam.session}</div></div><span className={`border px-2 py-1 text-[10px] font-semibold uppercase ${exam.published ? "border-emerald-200 text-emerald-800" : "border-slate-300 text-slate-600"}`}>{exam.published ? "Published" : "Draft"}</span></div>) : <p className="px-4 py-8 text-sm text-slate-500">No future examinations scheduled.</p>}</section>
    </div>
    <div className="mt-5 grid gap-5 xl:grid-cols-[1.2fr_1fr]">
      <section className="border border-slate-200 bg-white"><div className="flex items-center justify-between border-b border-slate-200 px-4 py-3"><h3 className="text-sm font-semibold">Recent fee transactions</h3><Link href="/fees" className="text-xs font-semibold text-[#315B85]">Fee ledger</Link></div><div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead className="bg-slate-50 text-[11px] uppercase tracking-wide text-slate-500"><tr><th className="px-4 py-2.5">Student</th><th className="px-4 py-2.5">Payment date</th><th className="px-4 py-2.5">Method</th><th className="px-4 py-2.5 text-right">Amount</th></tr></thead><tbody>{payments.map((payment) => <tr key={payment.id} className="border-t border-slate-100"><td className="px-4 py-2.5">{payment.invoice.student.user.name}</td><td className="px-4 py-2.5 text-slate-600">{payment.paidAt.toLocaleDateString()}</td><td className="px-4 py-2.5 text-slate-600">{payment.method}</td><td className="px-4 py-2.5 text-right font-medium tabular-nums">{money(payment.amount)}</td></tr>)}</tbody></table>{!payments.length && <p className="px-4 py-6 text-sm text-slate-500">No fee payments recorded.</p>}</div></section>
      <section className="border border-slate-200 bg-white"><div className="flex items-center justify-between border-b border-slate-200 px-4 py-3"><h3 className="text-sm font-semibold">Student services queue</h3><Link href="/requests" className="text-xs font-semibold text-[#315B85]">Review requests <ArrowRight size={12} className="inline"/></Link></div><div className="flex items-center justify-between px-4 py-4"><div className="flex items-center gap-3"><div className="flex h-8 w-8 items-center justify-center border border-amber-200 bg-amber-50 text-amber-800"><Users size={15}/></div><div><div className="text-sm font-medium">Awaiting administrative action</div><div className="text-xs text-slate-500">Submitted or under review</div></div></div><span className="text-xl font-semibold tabular-nums">{pendingRequests}</span></div><div className="border-t border-slate-100 px-4 py-3 text-xs text-slate-500"><CreditCard size={14} className="mr-1 inline"/>Fee receivable: {money(outstanding)}</div></section>
    </div>
    <div className="mt-5 grid gap-5 xl:grid-cols-[1.2fr_1fr]">
      <section className="border border-slate-200 bg-white"><div className="flex items-center justify-between border-b border-slate-200 px-4 py-3"><h3 className="text-sm font-semibold">Recent student registrations</h3><Link href="/students" className="text-xs font-semibold text-[#315B85]">Student register</Link></div><div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead className="bg-slate-50 text-[11px] uppercase tracking-wide text-slate-500"><tr><th className="px-4 py-2.5">Register no. / student</th><th className="px-4 py-2.5">Programme</th><th className="px-4 py-2.5">Year</th></tr></thead><tbody>{recentStudents.map(student => <tr key={student.id} className="border-t border-slate-100"><td className="px-4 py-2.5"><div className="font-medium">{student.user.name}</div><div className="text-xs text-slate-500">{student.studentId}</div></td><td className="px-4 py-2.5">{student.programme?.code ?? student.department}</td><td className="px-4 py-2.5">Year {student.year}</td></tr>)}</tbody></table>{!recentStudents.length && <p className="px-4 py-6 text-sm text-slate-500">No student registrations recorded.</p>}</div></section>
      <section className="border border-slate-200 bg-white"><div className="flex items-center justify-between border-b border-slate-200 px-4 py-3"><h3 className="text-sm font-semibold">Recent notifications</h3><Link href="/notifications" className="text-xs font-semibold text-[#315B85]">Notification history</Link></div>{recentNotices.map(notice => <div key={notice.id} className="border-b border-slate-100 px-4 py-3 last:border-0"><div className="flex justify-between gap-3"><span className="text-[10px] font-semibold uppercase text-[#315B85]">{notice.category}</span><time className="text-[10px] text-slate-500">{notice.createdAt.toLocaleDateString()}</time></div><div className="mt-1 text-sm font-medium">{notice.title}</div><p className="mt-0.5 text-xs text-slate-500">{notice.message}</p></div>)}{!recentNotices.length && <p className="px-4 py-8 text-sm text-slate-500">No recent notifications for the administrator account.</p>}</section>
    </div>
  </DashboardLayout>;
}
