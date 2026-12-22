import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { DashboardLayout } from "../../dashboard-layout";
import { PrintButton } from "@/components/print-button";
import { attendancePercentage, gradeForPercentage, hallTicketEligibility } from "@/lib/academic";

export const instant = false;
export default async function StudentPortalSection({ params }: { params: Promise<{ section: string }> }) {
  const { section } = await params;
  const context = await requireRole("STUDENT");
  if (!context.student) throw new Error("Student profile is not configured for this account.");
  const student = context.student;
  if (section === "profile") {
    const profile = await prisma.studentProfile.findUnique({ where: { id: student.id }, include: { user: true, programme: true } });
    if (!profile) notFound();
    return <DashboardLayout title="My Profile" roles={["STUDENT"]}><PageHeading eyebrow="Student records" title="Personal and academic information"/><div className="grid gap-5 lg:grid-cols-[1fr_1fr]"><section className="border border-slate-200 bg-white"><h3 className="border-b border-slate-200 px-4 py-3 text-sm font-semibold">Personal details</h3><dl className="divide-y divide-slate-100">{[["Full name", profile.user.name], ["Register number", profile.studentId], ["Email", profile.user.email], ["Phone", profile.phone], ["Enrollment date", profile.enrollmentDate.toLocaleDateString()]].map(([label, value]) => <Definition key={label} label={label} value={value}/>)}</dl></section><section className="border border-slate-200 bg-white"><h3 className="border-b border-slate-200 px-4 py-3 text-sm font-semibold">Academic record</h3><dl className="divide-y divide-slate-100"><Definition label="Department" value={profile.department}/><Definition label="Programme" value={profile.programme?.name ?? `BSc ${profile.department}`}/><Definition label="Current year" value={`Year ${profile.year}`}/><Definition label="Academic year" value="2026–2027"/><Definition label="Current semester" value="Semester I"/></dl></section></div></DashboardLayout>;
  }
  if (section === "courses") {
    const enrollments = await prisma.studentCourse.findMany({ where: { studentId: student.id }, include: { course: { include: { teacher: { include: { user: true } } } } }, orderBy: { course: { code: "asc" } } });
    return <DashboardLayout title="My Courses" roles={["STUDENT"]}><PageHeading eyebrow="My academics" title="Enrolled courses"/><AcademicTable headings={["Course", "Department", "Faculty", "Credits"]} rows={enrollments.map(({ course }) => [<span key="course"><b>{course.code}</b><br/><span className="text-xs text-slate-500">{course.name}</span></span>, course.department, course.teacher?.user.name ?? "Not assigned", course.credits])}/></DashboardLayout>;
  }
  if (section === "timetable") {
    const entries = await prisma.timetableEntry.findMany({ where: { course: { students: { some: { studentId: student.id } } } }, include: { course: true, teacher: { include: { user: true } } }, orderBy: [{ dayOfWeek: "asc" }, { startsAt: "asc" }] });
    return <DashboardLayout title="My Timetable" roles={["STUDENT"]}><PageHeading eyebrow="My academics" title="Weekly class timetable"/><AcademicTable headings={["Day", "Time", "Course", "Faculty", "Classroom"]} rows={entries.map(entry => [["", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday"][entry.dayOfWeek], `${entry.startsAt}–${entry.endsAt}`, `${entry.course.code} · ${entry.course.name}`, entry.teacher.user.name, entry.classroom])}/>{!entries.length && <Empty>No timetable entries have been published for your courses.</Empty>}</DashboardLayout>;
  }
  if (section === "attendance") {
    const enrollments = await prisma.studentCourse.findMany({ where: { studentId: student.id }, include: { course: true } });
    const rows = await Promise.all(enrollments.map(async ({ course }) => {
      const attendance = await prisma.attendance.findMany({ where: { studentId: student.id, courseId: course.id } });
      const pct = attendancePercentage(attendance.filter(item => item.present).length, attendance.length);
      return [course.code, course.name, attendance.filter(item => item.present).length, attendance.length, `${pct.toFixed(1)}%`, pct < 75 ? "Shortage" : "On track"];
    }));
    return <DashboardLayout title="My Attendance" roles={["STUDENT"]}><PageHeading eyebrow="My academics" title="Course attendance"/><AcademicTable headings={["Course", "Subject", "Present", "Classes", "Attendance", "Standing"]} rows={rows} statusColumn/>{!rows.length && <Empty>No course attendance available.</Empty>}<p className="mt-3 text-xs text-slate-500">Minimum attendance requirement: 75%. Shortage is calculated using recorded class sessions.</p></DashboardLayout>;
  }
  if (section === "examinations") {
    const entries = await prisma.examination.findMany({ where: { published: true, course: { students: { some: { studentId: student.id } } } }, include: { course: true }, orderBy: { examDate: "asc" } });
    return <DashboardLayout title="Examination Schedule" roles={["STUDENT"]}><PageHeading eyebrow="My academics" title="Examination schedule"/><AcademicTable headings={["Date", "Session", "Course", "Examination", "Maximum marks"]} rows={entries.map(exam => [exam.examDate.toLocaleDateString(), exam.session, `${exam.course.code} · ${exam.course.name}`, exam.title, exam.maxMarks])}/>{!entries.length && <Empty>No examination schedules have been published.</Empty>}</DashboardLayout>;
  }
  if (section === "results") {
    const scores = await prisma.examScore.findMany({ where: { studentId: student.id, published: true }, include: { course: true }, orderBy: { createdAt: "desc" } });
    return <DashboardLayout title="Published Results" roles={["STUDENT"]}><PageHeading eyebrow="My academics" title="Published examination results"/><AcademicTable headings={["Course", "Assessment", "Obtained", "Percentage", "Grade"]} rows={scores.map(score => { const pct = score.obtained / score.maxMarks * 100; return [`${score.course.code} · ${score.course.name}`, score.examName, `${score.obtained} / ${score.maxMarks}`, `${pct.toFixed(1)}%`, gradeForPercentage(pct)]; })}/>{!scores.length && <Empty>Results will appear here after the institution publishes them.</Empty>}</DashboardLayout>;
  }
  if (section === "hall-ticket") {
    const [enrollments, invoices, exams] = await Promise.all([
      prisma.studentCourse.findMany({
        where: { studentId: student.id },
        include: { course: { include: { attendance: { where: { studentId: student.id } } } } },
      }),
      prisma.feeInvoice.findMany({ where: { studentId: student.id } }),
      prisma.examination.findMany({ where: { published: true, course: { students: { some: { studentId: student.id } } }, examDate: { gte: new Date() } }, include: { course: true }, orderBy: { examDate: "asc" } }),
    ]);
    const attendanceRows = enrollments.map(({ course }) => {
      const sessions = course.attendance;
      const pct = attendancePercentage(sessions.filter(session => session.present).length, sessions.length);
      return { course, pct, sessions: sessions.length };
    });
    const balance = invoices.reduce((sum, invoice) => sum + invoice.totalFee - invoice.amountPaid, 0);
    const eligibility = hallTicketEligibility({
      attendanceByCourse: attendanceRows.map(({ sessions, course }) => ({ present: course.attendance.filter(session => session.present).length, total: sessions })),
      outstandingBalance: balance,
      hasPublishedExamination: exams.length > 0,
    });
    const { eligible, attendanceEligible } = eligibility;
    return <DashboardLayout title="Hall Ticket" roles={["STUDENT"]}><PageHeading eyebrow="Examination services" title="Hall ticket eligibility"/><section className="max-w-3xl border border-slate-300 bg-white p-5 print:border-0"><div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4"><div><div className="text-xs font-semibold uppercase tracking-wide text-slate-500">EduManage Campus Portal · Examination Office</div><h3 className="mt-2 text-lg font-semibold">Examination admission status</h3></div><div className={`border px-3 py-1.5 text-xs font-bold uppercase ${eligible ? "border-emerald-300 text-emerald-800" : "border-red-300 text-red-800"}`}>{eligible ? "Eligible" : "Not eligible"}</div></div><dl className="grid gap-3 border-b border-slate-200 py-4 sm:grid-cols-2"><Definition label="Student" value={context.user.name}/><Definition label="Register number" value={student.studentId}/><Definition label="Department" value={student.department}/><Definition label="Programme / year" value={`BSc ${student.department} · Year ${student.year}`}/></dl><div className="py-4"><div className="mb-2 text-sm font-semibold">Eligibility checks</div><AcademicTable headings={["Requirement", "Status"]} rows={[["Attendance at least 75% in every enrolled course", attendanceEligible ? "Met" : "Not met"], ["No outstanding fee balance", balance <= 0 ? "Met" : `Outstanding ${money(balance)}`], ["Upcoming examination schedule exists", exams.length > 0 ? "Met" : "Not scheduled"]]} statusColumn/></div>{eligible && <div className="border-t border-slate-200 py-4"><div className="mb-2 text-sm font-semibold">Examination schedule</div><AcademicTable headings={["Date", "Session", "Course", "Examination"]} rows={exams.map(exam => [exam.examDate.toLocaleDateString(), exam.session, exam.course.code, exam.title])}/></div>}<p className="mt-3 text-xs text-slate-500">Eligibility reflects current attendance and fee records. This preview is not an official admit card until released by the institution.</p></section>{eligible && <div className="mt-3"><PrintButton label="Print hall ticket"/></div>}</DashboardLayout>;
  }
  if (section === "fees" || section === "payment-history") {
    const invoices = await prisma.feeInvoice.findMany({ where: { studentId: student.id }, include: { payments: { orderBy: { paidAt: "desc" } } }, orderBy: { dueDate: "asc" } });
    return <DashboardLayout title="Fee Details" roles={["STUDENT"]}><PageHeading eyebrow="Student finance" title="Fee ledger and payment history"/><AcademicTable headings={["Invoice", "Due date", "Total", "Paid", "Balance", "Status"]} rows={invoices.map(invoice => [invoice.title, invoice.dueDate.toLocaleDateString(), money(invoice.totalFee), money(invoice.amountPaid), money(invoice.totalFee - invoice.amountPaid), invoice.status])} statusColumn/><div className="mt-5 border border-slate-200 bg-white"><div className="border-b border-slate-200 px-4 py-3 text-sm font-semibold">Payment history</div><AcademicTable headings={["Receipt reference", "Date", "Method", "Amount", "Note"]} rows={invoices.flatMap(invoice => invoice.payments.map(payment => [`PAY-${payment.id.slice(-8).toUpperCase()}`, payment.paidAt.toLocaleDateString(), payment.method, money(payment.amount), payment.note ?? "—"]))}/>{!invoices.some(invoice => invoice.payments.length) && <Empty>No payments recorded yet.</Empty>}</div><p className="mt-3 text-xs text-slate-500">This portal displays recorded payments only. No online payment processing is enabled.</p></DashboardLayout>;
  }
  if (section === "certificates") {
    const profile = await prisma.studentProfile.findUnique({ where: { id: student.id }, include: { certificates: { orderBy: { issuedAt: "desc" } } } });
    return <DashboardLayout title="My Certificates" roles={["STUDENT"]}><PageHeading eyebrow="Student services" title="Certificates issued"/><div className="space-y-3">{profile?.certificates.map(certificate => <article key={certificate.id} className="flex flex-wrap items-center justify-between gap-3 border border-slate-200 bg-white px-4 py-3"><div><div className="text-sm font-semibold">{certificate.certificateType}</div><div className="mt-1 text-xs text-slate-500">{certificate.certificateNo} · Issued {certificate.issuedAt.toLocaleDateString()}</div></div><PrintButton label="Print certificate"/></article>)}</div>{!profile?.certificates.length && <Empty>No certificates are available. Contact Student Services to request one.</Empty>}<p className="mt-3 text-xs text-slate-500">Printed copies are previews for this demonstration portal; verify official certificates with the issuing office.</p></DashboardLayout>;
  }
  if (section === "notifications") {
    const notifications = await prisma.notification.findMany({ where: { recipientId: context.user.id }, orderBy: { createdAt: "desc" } });
    return <DashboardLayout title="Notifications" roles={["STUDENT"]}><PageHeading eyebrow="Student services" title="Notification history"/><div className="border border-slate-200 bg-white">{notifications.map(item => <article key={item.id} className={`border-b border-slate-100 px-4 py-3 last:border-0 ${item.readAt ? "" : "border-l-2 border-l-[#315B85] bg-slate-50"}`}><div className="flex items-center justify-between gap-3"><span className="text-[10px] font-semibold uppercase tracking-wide text-[#315B85]">{item.category}</span><time className="text-[10px] text-slate-500">{item.createdAt.toLocaleString()}</time></div><h3 className="mt-1 text-sm font-semibold">{item.title}</h3><p className="mt-1 text-sm text-slate-600">{item.message}</p>{item.href && <Link href={item.href} className="mt-1 inline-block text-xs font-semibold text-[#315B85]">Open</Link>}</article>)}{!notifications.length && <Empty>No notifications yet.</Empty>}</div></DashboardLayout>;
  }
  notFound();
}

function PageHeading({ eyebrow, title }: { eyebrow: string; title: string }) {
  return <div className="mb-4 border-b border-slate-300 pb-4"><div className="text-xs uppercase tracking-wide text-slate-500">{eyebrow}</div><h2 className="mt-1 text-xl font-semibold">{title}</h2></div>;
}

function Definition({ label, value }: { label: string; value: string }) {
  return <div className="flex justify-between gap-4 px-4 py-3 text-sm"><dt className="text-slate-500">{label}</dt><dd className="text-right font-medium text-slate-800">{value}</dd></div>;
}

function AcademicTable({ headings, rows, statusColumn = false }: { headings: string[]; rows: React.ReactNode[][]; statusColumn?: boolean }) {
  return <div className="overflow-x-auto border border-slate-200 bg-white"><table className="w-full min-w-[560px] text-left text-sm"><thead className="bg-slate-50 text-[11px] uppercase tracking-wide text-slate-500"><tr>{headings.map(heading => <th key={heading} className="px-4 py-2.5">{heading}</th>)}</tr></thead><tbody>{rows.map((row, i) => <tr key={i} className="border-t border-slate-100">{row.map((cell, j) => <td key={j} className="px-4 py-3">{statusColumn && j === row.length - 1 ? <span className={`border px-2 py-1 text-[10px] font-semibold uppercase ${String(cell).includes("Shortage") || String(cell).includes("Not") || String(cell).includes("Outstanding") ? "border-amber-200 text-amber-800" : "border-emerald-200 text-emerald-800"}`}>{cell}</span> : cell}</td>)}</tr>)}</tbody></table></div>;
}

function Empty({ children }: { children: React.ReactNode }) {
  return <p className="px-4 py-8 text-sm text-slate-500">{children}</p>;
}

function money(amount: number) {
  return `$${amount.toLocaleString("en-US", { maximumFractionDigits: 2 })}`;
}
