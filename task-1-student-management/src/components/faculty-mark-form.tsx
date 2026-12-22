"use client";

import { useState } from "react";
import { createExam } from "@/app/actions";

type CourseOption = {
  id: string;
  code: string;
  name: string;
  students: { id: string; registerNo: string; name: string }[];
};

export function FacultyMarkForm({ courses }: { courses: CourseOption[] }) {
  const [courseId, setCourseId] = useState(courses[0]?.id ?? "");
  const selectedCourse = courses.find((course) => course.id === courseId);
  return <form action={createExam} className="space-y-3 border border-slate-200 bg-white p-4">
    <h3 className="text-sm font-semibold">Record assessment</h3>
    <label className="block text-xs font-semibold">Course<select name="courseId" required value={courseId} onChange={(event) => setCourseId(event.target.value)} className="mt-1 h-9 w-full border border-slate-300 bg-white px-2.5 text-sm focus:outline-2 focus:outline-[#315B85]">{courses.map(course => <option key={course.id} value={course.id}>{course.code} · {course.name}</option>)}</select></label>
    <label className="block text-xs font-semibold">Student<select name="studentId" required className="mt-1 h-9 w-full border border-slate-300 bg-white px-2.5 text-sm focus:outline-2 focus:outline-[#315B85]">{selectedCourse?.students.map(student => <option key={student.id} value={student.id}>{student.registerNo} · {student.name}</option>)}</select></label>
    <label className="block text-xs font-semibold">Assessment name<input name="examName" required placeholder="Internal Assessment 1" className="mt-1 h-9 w-full border border-slate-300 px-2.5 text-sm"/></label>
    <div className="grid grid-cols-2 gap-3"><label className="block text-xs font-semibold">Max marks<input name="maxMarks" type="number" min="1" defaultValue="50" required className="mt-1 h-9 w-full border border-slate-300 px-2.5 text-sm"/></label><label className="block text-xs font-semibold">Obtained<input name="obtained" type="number" min="0" required className="mt-1 h-9 w-full border border-slate-300 px-2.5 text-sm"/></label></div>
    <button disabled={!selectedCourse?.students.length} className="w-full bg-[#183153] px-4 py-2.5 text-sm font-medium text-white disabled:bg-slate-400">Save marks</button>
  </form>;
}
