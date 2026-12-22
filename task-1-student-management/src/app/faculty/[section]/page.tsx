import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { DashboardLayout } from "../../dashboard-layout";
import { saveAttendance } from "../../actions";
import { FacultyMarkForm } from "@/components/faculty-mark-form";
import { attendancePercentage, gradeForPercentage } from "@/lib/academic";

export const instant = false;
const weekdays = ["", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];

export default async function FacultySection({ params, searchParams }: { params: Promise<{ section: string }>; searchParams: Promise<{ courseId?: string; date?: string }> }) {
  const [{ section }, query, context] = await Promise.all([params, searchParams, requireRole("FACULTY")]);
  if (!context.teacher) throw new Error("Faculty profile is not configured for this account.");
  const courses = await prisma.course.findMany({ where: { teacherId: context.teacher.id }, include: { students: { include: { student: { include: { user: true } } } }, timetableEntries: true }, orderBy: { code: "asc" } });
  const courseIds = courses.map(course => course.id);
  const input = "mt-1 h-9 w-full border border-slate-300 bg-white px-2.5 text-sm focus:outline-2 focus:outline-[#315B85]";
  if (section === "profile") return <DashboardLayout title="My Profile" roles={["FACULTY"]}><Heading title="Faculty profile" detail="Personal and academic information linked to your faculty account."/><section className="max-w-2xl border border-slate-200 bg-white"><dl className="divide-y divide-slate-100">{[["Name", context.user.name], ["Email", context.user.email], ["Department", context.teacher.department], ["Specialization", context.teacher.specialization], ["Phone", context.teacher.phone]].map(([label, value]) => <div key={label} className="flex justify-between gap-4 px-4 py-3 text-sm"><dt className="text-slate-500">{label}</dt><dd className="text-right font-medium text-slate-800">{value}</dd></div>)}</dl></section></DashboardLayout>;
  if (section === "timetable") {
    const entries = await prisma.timetableEntry.findMany({ where: { teacherId: context.teacher.id }, include: { course: true }, orderBy: [{ dayOfWeek: "asc" }, { startsAt: "asc" }] });
    return <DashboardLayout title="My Timetable" roles={["FACULTY"]}><Heading title="Weekly teaching timetable" detail="Classes assigned to your faculty account."/><div className="overflow-x-auto border border-slate-200 bg-white"><table className="w-full min-w-[600px] text-left text-sm"><thead className="bg-slate-50 text-[11px] uppercase text-slate-500"><tr><th className="px-4 py-3">Day</th><th className="px-4 py-3">Time</th><th className="px-4 py-3">Course</th><th className="px-4 py-3">Classroom</th></tr></thead><tbody>{entries.map(entry => <tr key={entry.id} className="border-t border-slate-100"><td className="px-4 py-3">{weekdays[entry.dayOfWeek]}</td><td className="px-4 py-3 tabular-nums">{entry.startsAt}–{entry.endsAt}</td><td className="px-4 py-3">{entry.course.code} · {entry.course.name}</td><td className="px-4 py-3">{entry.classroom}</td></tr>)}</tbody></table>{!entries.length && <p className="px-4 py-6 text-sm text-slate-500">No timetable entries have been assigned.</p>}</div></DashboardLayout>;
  }
  if (section === "courses") return <DashboardLayout title="My Courses" roles={["FACULTY"]}><Heading title="Assigned courses" detail="Courses assigned to your faculty account."/><div className="overflow-x-auto border border-slate-200 bg-white"><table className="w-full text-left text-sm"><thead className="bg-slate-50 text-[11px] uppercase text-slate-500"><tr><th className="px-4 py-3">Course</th><th className="px-4 py-3">Department</th><th className="px-4 py-3">Enrolled</th><th className="px-4 py-3">Timetable</th></tr></thead><tbody>{courses.map(course => <tr key={course.id} className="border-t border-slate-100"><td className="px-4 py-3"><div className="font-medium">{course.code} · {course.name}</div></td><td className="px-4 py-3">{course.department}</td><td className="px-4 py-3 tabular-nums">{course.students.length}</td><td className="px-4 py-3 text-xs">{course.timetableEntries.map(entry => `${weekdays[entry.dayOfWeek]} ${entry.startsAt}–${entry.endsAt}`).join(", ") || "Not scheduled"}</td></tr>)}</tbody></table></div></DashboardLayout>;
  if (section === "students") {
    const allStudents = Array.from(
      new Map(
        courses.flatMap((course) =>
          course.students.map(({ student }) => [
            student.id,
            {
              student,
              courses: courses
                .filter((assignedCourse) => assignedCourse.students.some((enrollment) => enrollment.studentId === student.id))
                .map((assignedCourse) => assignedCourse.code),
            },
          ] as const),
        ),
      ).values(),
    );
    return <DashboardLayout title="Student Records" roles={["FACULTY"]}><Heading title="Students in assigned courses" detail={`${allStudents.length} students across your course sections.`}/><div className="overflow-x-auto border border-slate-200 bg-white"><table className="w-full text-left text-sm"><thead className="bg-slate-50 text-[11px] uppercase text-slate-500"><tr><th className="px-4 py-3">Student / register no.</th><th className="px-4 py-3">Department</th><th className="px-4 py-3">Year</th><th className="px-4 py-3">Enrolled courses</th></tr></thead><tbody>{allStudents.map(({ student, courses: enrolled }) => <tr key={student.id} className="border-t border-slate-100"><td className="px-4 py-3"><div className="font-medium">{student.user.name}</div><div className="text-xs text-slate-500">{student.studentId}</div></td><td className="px-4 py-3">{student.department}</td><td className="px-4 py-3">{student.year}</td><td className="px-4 py-3 text-xs">{enrolled.join(", ")}</td></tr>)}</tbody></table></div></DashboardLayout>;
  }
  if (section === "attendance") {
    const courseId = query.courseId ?? courses[0]?.id;
    const date = query.date ?? new Date().toISOString().slice(0, 10);
    const course = courses.find(item => item.id === courseId);
    const currentDate = new Date(date);
    const records = course ? await prisma.attendance.findMany({ where: { courseId: course.id, date: currentDate } }) : [];
    const existing = new Map(records.map(record => [record.studentId, record.present]));
    return <DashboardLayout title="Mark Attendance" roles={["FACULTY"]}><Heading title="Course attendance" detail="Attendance can only be marked for courses assigned to your faculty account."/><div className="grid gap-4 lg:grid-cols-[250px_1fr]"><form className="h-fit space-y-3 border border-slate-200 bg-white p-4"><label className="block text-xs font-semibold">Course<select name="courseId" defaultValue={courseId} className={input}>{courses.map(item => <option key={item.id} value={item.id}>{item.code} · {item.name}</option>)}</select></label><label className="block text-xs font-semibold">Date<input name="date" type="date" defaultValue={date} className={input}/></label><button className="w-full border border-[#315B85] py-2 text-xs font-semibold text-[#315B85]">Load roster</button></form>{course ? <form action={saveAttendance} className="border border-slate-200 bg-white"><input type="hidden" name="courseId" value={course.id}/><input type="hidden" name="date" value={date}/><div className="border-b border-slate-200 px-4 py-3"><div className="text-sm font-semibold">{course.code} · {course.name}</div><div className="text-xs text-slate-500">{currentDate.toLocaleDateString()}</div></div><div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead className="bg-slate-50 text-[11px] uppercase text-slate-500"><tr><th className="px-4 py-2.5">Student</th><th className="px-4 py-2.5 text-right">Attendance status</th></tr></thead><tbody>{course.students.map(({ student }) => { const present = existing.get(student.id) ?? true; return <tr key={student.id} className="border-t border-slate-100"><td className="px-4 py-2.5"><div className="font-medium">{student.user.name}</div><div className="text-xs text-slate-500">{student.studentId}</div></td><td className="px-4 py-2.5 text-right"><select name={`student-${student.id}`} defaultValue={present ? "present" : "absent"} className="h-8 border border-slate-300 px-2 text-xs focus:outline-2 focus:outline-[#315B85]"><option value="present">Present</option><option value="absent">Absent</option></select></td></tr>; })}</tbody></table></div><div className="flex justify-end border-t border-slate-200 p-3"><button className="bg-[#183153] px-4 py-2 text-xs font-medium text-white">Save attendance</button></div></form> : <div className="border border-slate-200 bg-white p-6 text-sm text-slate-500">No courses are assigned to your account.</div>}</div></DashboardLayout>;
  }
  if (section === "assessment" || section === "assessments" || section === "marks") {
    const rosterByCourse = courses.map(course => ({
      id: course.id,
      code: course.code,
      name: course.name,
      students: course.students.map(({ student }) => ({ id: student.id, registerNo: student.studentId, name: student.user.name })),
    }));
    const performance = await prisma.examScore.findMany({
      where: { courseId: { in: courseIds } },
      include: { student: { include: { user: true, attendance: { where: { courseId: { in: courseIds } } } } }, course: true },
      orderBy: { updatedAt: "desc" },
    });
    return <DashboardLayout title="Internal Assessment" roles={["FACULTY"]}><Heading title="Enter internal marks" detail="Review course performance and enter marks for assigned students. Final result publication remains an administrator function."/><div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_340px]"><section className="border border-slate-200 bg-white"><div className="border-b border-slate-200 px-4 py-3 text-sm font-semibold">Student performance</div><div className="overflow-x-auto"><table className="w-full min-w-[680px] text-left text-sm"><thead className="bg-slate-50 text-[11px] uppercase text-slate-500"><tr><th className="px-4 py-2.5">Student</th><th className="px-4 py-2.5">Course</th><th className="px-4 py-2.5">Assessment</th><th className="px-4 py-2.5">Marks</th><th className="px-4 py-2.5">Grade</th><th className="px-4 py-2.5">Attendance</th><th className="px-4 py-2.5">Result</th></tr></thead><tbody>{performance.map(score => { const pct = score.obtained / score.maxMarks * 100; const sessions = score.student.attendance.filter(item => item.courseId === score.courseId); const presence = attendancePercentage(sessions.filter(item => item.present).length, sessions.length); return <tr key={score.id} className="border-t border-slate-100"><td className="px-4 py-3"><div>{score.student.user.name}</div><div className="text-xs text-slate-500">{score.student.studentId}</div></td><td className="px-4 py-3">{score.course.code}</td><td className="px-4 py-3">{score.examName}</td><td className="px-4 py-3 tabular-nums">{score.obtained}/{score.maxMarks} <span className="text-xs text-slate-500">({pct.toFixed(1)}%)</span></td><td className="px-4 py-3 font-semibold">{gradeForPercentage(pct)}</td><td className={`px-4 py-3 tabular-nums ${presence < 75 ? "font-semibold text-amber-800" : ""}`}>{presence.toFixed(1)}%</td><td className="px-4 py-3 text-xs">{score.published ? "Published" : "Unpublished"}</td></tr>; })}</tbody></table>{!performance.length && <p className="px-4 py-8 text-sm text-slate-500">No marks have been entered for your courses.</p>}</div></section><FacultyMarkForm courses={rosterByCourse}/></div></DashboardLayout>;
  }
  if (section === "examinations") {
    const exams = await prisma.examination.findMany({ where: { courseId: { in: courseIds } }, include: { course: true }, orderBy: { examDate: "asc" } });
    return <DashboardLayout title="Examination Schedule" roles={["FACULTY"]}><Heading title="Examinations" detail="Published schedules for courses assigned to you."/><div className="overflow-x-auto border border-slate-200 bg-white"><table className="w-full text-left text-sm"><thead className="bg-slate-50 text-[11px] uppercase text-slate-500"><tr><th className="px-4 py-3">Date / session</th><th className="px-4 py-3">Course</th><th className="px-4 py-3">Examination</th><th className="px-4 py-3">Maximum marks</th><th className="px-4 py-3">Status</th></tr></thead><tbody>{exams.map(exam => <tr key={exam.id} className="border-t border-slate-100"><td className="px-4 py-3">{exam.examDate.toLocaleDateString()}<div className="text-xs text-slate-500">{exam.session}</div></td><td className="px-4 py-3">{exam.course.code}</td><td className="px-4 py-3">{exam.title}</td><td className="px-4 py-3 tabular-nums">{exam.maxMarks}</td><td className="px-4 py-3 text-xs">{exam.published ? "Results published" : "Scheduled"}</td></tr>)}</tbody></table></div></DashboardLayout>;
  }
  notFound();
}

function Heading({ title, detail }: { title: string; detail: string }) {
  return <div className="mb-4 border-b border-slate-300 pb-4"><div className="text-xs uppercase tracking-wide text-slate-500">Faculty workspace · Semester I</div><h2 className="mt-1 text-xl font-semibold">{title}</h2><p className="mt-1 text-sm text-slate-600">{detail}</p></div>;
}
