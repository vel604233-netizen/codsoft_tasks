import { CalendarDays } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { DashboardLayout } from "../dashboard-layout";
import { createTimetableEntry, deleteTimetableEntry } from "../actions";
import { DeleteButton } from "@/components/delete-button";

export const instant = false;
const weekdays = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];

export default async function TimetablePage() {
  const [entries, courses, teachers] = await Promise.all([
    prisma.timetableEntry.findMany({ include: { course: true, teacher: { include: { user: true } } }, orderBy: [{ dayOfWeek: "asc" }, { startsAt: "asc" }] }),
    prisma.course.findMany({ orderBy: { code: "asc" } }),
    prisma.teacherProfile.findMany({ include: { user: true }, orderBy: { department: "asc" } }),
  ]);
  const input = "mt-1 h-9 w-full border border-slate-300 bg-white px-2.5 text-sm focus:outline-2 focus:outline-[#315B85]";
  return <DashboardLayout title="Timetable" roles={["ADMIN"]}>
    <div className="mb-4 flex flex-wrap items-end justify-between gap-3 border-b border-slate-300 pb-4"><div><div className="text-xs uppercase tracking-wide text-slate-500">Academic year 2026–2027 · Semester I</div><h2 className="mt-1 text-xl font-semibold">Weekly timetable</h2></div><div className="flex items-center gap-2 text-sm text-slate-500"><CalendarDays size={16}/> {entries.length} sessions scheduled</div></div>
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
      <section className="overflow-x-auto border border-slate-200 bg-white">
        <table className="min-w-[700px] w-full table-fixed text-left"><thead className="bg-slate-50 text-[11px] uppercase tracking-wide text-slate-500"><tr><th className="w-24 px-3 py-3">Day</th><th className="px-3 py-3">Time</th><th className="px-3 py-3">Course</th><th className="px-3 py-3">Faculty</th><th className="px-3 py-3">Room</th><th className="w-16 px-2 py-3"></th></tr></thead><tbody>
          {weekdays.map((day, index) => {
            const dayEntries = entries.filter((entry) => entry.dayOfWeek === index + 1);
            return dayEntries.map((entry, rowIndex) => <tr key={entry.id} className="border-t border-slate-200"><td className="px-3 py-3 align-top text-xs font-semibold text-slate-700">{rowIndex === 0 ? day : ""}</td><td className="px-3 py-3 text-xs tabular-nums text-slate-600">{entry.startsAt}–{entry.endsAt}</td><td className="px-3 py-3"><div className="text-sm font-medium">{entry.course.name}</div><div className="text-xs text-slate-500">{entry.course.code}</div></td><td className="px-3 py-3 text-xs text-slate-600">{entry.teacher.user.name}</td><td className="px-3 py-3 text-xs text-slate-600">{entry.classroom}</td><td className="px-2 py-3"><DeleteButton label="Remove" action={deleteTimetableEntry.bind(null, entry.id)}/></td></tr>);
          })}
        </tbody></table>
        {!entries.length && <div className="px-4 py-10 text-center text-sm text-slate-500">No timetable entries. Add a session to publish the weekly timetable.</div>}
      </section>
      <section className="border border-slate-200 bg-white">
        <div className="border-b border-slate-200 px-4 py-3"><h3 className="text-sm font-semibold">Schedule a class</h3><p className="mt-1 text-xs text-slate-500">Faculty and classroom conflicts are checked before saving.</p></div>
        <form action={createTimetableEntry} className="space-y-3 p-4">
          <label className="block text-xs font-semibold text-slate-700">Course<select name="courseId" required className={input}>{courses.map(course => <option key={course.id} value={course.id}>{course.code} · {course.name}</option>)}</select></label>
          <label className="block text-xs font-semibold text-slate-700">Faculty<select name="teacherId" required className={input}>{teachers.map(teacher => <option key={teacher.id} value={teacher.id}>{teacher.user.name}</option>)}</select></label>
          <label className="block text-xs font-semibold text-slate-700">Weekday<select name="dayOfWeek" required className={input}>{weekdays.map((day, i) => <option key={day} value={i + 1}>{day}</option>)}</select></label>
          <div className="grid grid-cols-2 gap-3"><label className="block text-xs font-semibold text-slate-700">Start time<input name="startsAt" type="time" required defaultValue="09:00" className={input}/></label><label className="block text-xs font-semibold text-slate-700">End time<input name="endsAt" type="time" required defaultValue="10:00" className={input}/></label></div>
          <label className="block text-xs font-semibold text-slate-700">Classroom<input name="classroom" required placeholder="Block A-101" className={input}/></label>
          <button className="w-full bg-[#183153] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#24466d]">Save timetable entry</button>
        </form>
      </section>
    </div>
  </DashboardLayout>;
}
