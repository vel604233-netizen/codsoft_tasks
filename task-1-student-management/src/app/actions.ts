"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { Role } from "@prisma/client";
import { requireActionRole } from "@/lib/auth";
import { createNotifications } from "@/lib/notifications";
import { randomUUID } from "node:crypto";
import { feeStatus } from "@/lib/academic";

const studentSchema = z.object({
  studentId: z.string().trim().min(3),
  name: z.string().trim().min(2),
  email: z.email().transform((value) => value.trim().toLowerCase()),
  phone: z.string().trim().min(7),
  department: z.string().trim().min(2),
  year: z.coerce.number().int().min(1).max(5),
  enrollmentDate: z.string().min(1),
  programmeId: z.string().optional(),
  courseIds: z.array(z.string().min(1)).optional(),
});

function isValidDateInput(value: string) {
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

export async function createStudent(formData: FormData) {
  await requireActionRole("ADMIN");
  const parsed = studentSchema.safeParse({ ...Object.fromEntries(formData), courseIds: formData.getAll("courseIds").map(String).filter(Boolean) });
  if (!parsed.success) throw new Error(parsed.error.issues[0].message);
  if (!isValidDateInput(parsed.data.enrollmentDate)) throw new Error("Provide a valid enrollment date.");
  if (new Set(parsed.data.courseIds ?? []).size !== (parsed.data.courseIds ?? []).length) throw new Error("Course enrolment contains duplicates.");
  if (parsed.data.courseIds?.length && await prisma.course.count({ where: { id: { in: parsed.data.courseIds } } }) !== parsed.data.courseIds.length) throw new Error("One or more selected courses do not exist.");
  if (parsed.data.programmeId) {
    const programme = await prisma.programme.findUnique({ where: { id: parsed.data.programmeId }, include: { department: true } });
    if (!programme || programme.department.name !== parsed.data.department) throw new Error("Student department must match the selected programme.");
  }
  const initialPassword = z.string().min(12).parse(formData.get("password"));
  const passwordHash = await bcrypt.hash(initialPassword, 12);
  const student = await prisma.studentProfile.create({
    data: {
      studentId: parsed.data.studentId,
      phone: parsed.data.phone,
      department: parsed.data.department,
      year: parsed.data.year,
      enrollmentDate: new Date(parsed.data.enrollmentDate),
      programme: parsed.data.programmeId ? { connect: { id: parsed.data.programmeId } } : undefined,
      user: { create: { name: parsed.data.name, email: parsed.data.email, passwordHash, role: Role.STUDENT } },
    },
  });
  if (parsed.data.courseIds?.length) {
    await prisma.studentCourse.createMany({ data: parsed.data.courseIds.map((courseId) => ({ studentId: student.id, courseId })) });
  }
  revalidatePath("/students");
  redirect("/students");
}

export async function updateStudent(id: string, formData: FormData) {
  await requireActionRole("ADMIN");
  const parsed = studentSchema.safeParse({ ...Object.fromEntries(formData), courseIds: formData.getAll("courseIds").map(String).filter(Boolean) });
  if (!parsed.success) throw new Error(parsed.error.issues[0].message);
  if (!isValidDateInput(parsed.data.enrollmentDate)) throw new Error("Provide a valid enrollment date.");
  if (new Set(parsed.data.courseIds ?? []).size !== (parsed.data.courseIds ?? []).length) throw new Error("Course enrolment contains duplicates.");
  if (parsed.data.courseIds?.length && await prisma.course.count({ where: { id: { in: parsed.data.courseIds } } }) !== parsed.data.courseIds.length) throw new Error("One or more selected courses do not exist.");
  if (parsed.data.programmeId) {
    const programme = await prisma.programme.findUnique({ where: { id: parsed.data.programmeId }, include: { department: true } });
    if (!programme || programme.department.name !== parsed.data.department) throw new Error("Student department must match the selected programme.");
  }
  await prisma.studentProfile.update({
    where: { id },
    data: {
      studentId: parsed.data.studentId,
      phone: parsed.data.phone,
      department: parsed.data.department,
      year: parsed.data.year,
      enrollmentDate: new Date(parsed.data.enrollmentDate),
      programme: parsed.data.programmeId ? { connect: { id: parsed.data.programmeId } } : { disconnect: true },
      user: { update: { name: parsed.data.name, email: parsed.data.email } },
    },
  });
  if (formData.has("courseIds")) {
    await prisma.studentCourse.deleteMany({ where: { studentId: id } });
    if (parsed.data.courseIds?.length) {
      await prisma.studentCourse.createMany({ data: parsed.data.courseIds.map((courseId) => ({ studentId: id, courseId })) });
    }
  }
  revalidatePath("/students");
  redirect("/students");
}

export async function deleteStudent(id: string) {
  await requireActionRole("ADMIN");
  await prisma.studentProfile.delete({ where: { id } });
  revalidatePath("/students");
  revalidatePath("/");
}

export async function createTeacher(formData: FormData) {
  await requireActionRole("ADMIN");
  const data = z.object({
    name: z.string().min(2), email: z.email().transform((value) => value.trim().toLowerCase()), phone: z.string().min(7),
    department: z.string().min(2), specialization: z.string().min(2),
    password: z.string().min(12),
  }).parse(Object.fromEntries(formData));
  const passwordHash = await bcrypt.hash(data.password, 12);
  await prisma.teacherProfile.create({
    data: { phone: data.phone, department: data.department, specialization: data.specialization,
      user: { create: { name: data.name, email: data.email, passwordHash, role: Role.FACULTY } } },
  });
  revalidatePath("/teachers"); redirect("/teachers");
}

export async function updateTeacher(id: string, formData: FormData) {
  await requireActionRole("ADMIN");
  const data = z.object({
    name: z.string().min(2), email: z.email().transform((value) => value.trim().toLowerCase()), phone: z.string().min(7),
    department: z.string().min(2), specialization: z.string().min(2),
  }).parse(Object.fromEntries(formData));
  await prisma.teacherProfile.update({
    where: { id },
    data: { phone: data.phone, department: data.department, specialization: data.specialization,
      user: { update: { name: data.name, email: data.email } } },
  });
  revalidatePath("/teachers"); redirect("/teachers");
}

export async function deleteTeacher(id: string) {
  await requireActionRole("ADMIN");
  await prisma.teacherProfile.delete({ where: { id } });
  revalidatePath("/teachers"); revalidatePath("/");
}

export async function createCourse(formData: FormData) {
  await requireActionRole("ADMIN");
  const data = z.object({
    code: z.string().min(2), name: z.string().min(2), department: z.string().min(2),
    credits: z.coerce.number().int().min(1).max(10), teacherId: z.string().optional(),
  }).parse(Object.fromEntries(formData));
  await prisma.course.create({ data: { ...data, teacherId: data.teacherId || null } });
  revalidatePath("/courses"); redirect("/courses");
}

export async function updateCourse(id: string, formData: FormData) {
  await requireActionRole("ADMIN");
  const data = z.object({
    code: z.string().min(2), name: z.string().min(2), department: z.string().min(2),
    credits: z.coerce.number().int().min(1).max(10), teacherId: z.string().optional(),
  }).parse(Object.fromEntries(formData));
  await prisma.course.update({ where: { id }, data: { ...data, teacherId: data.teacherId || null } });
  revalidatePath("/courses"); redirect("/courses");
}

export async function deleteCourse(id: string) {
  await requireActionRole("ADMIN");
  await prisma.course.delete({ where: { id } });
  revalidatePath("/courses"); revalidatePath("/");
}

export async function saveAttendance(formData: FormData) {
  const context = await requireActionRole("ADMIN", "FACULTY");
  const courseId = String(formData.get("courseId"));
  if (context.role === "FACULTY" && (!context.teacher || !(await prisma.course.findFirst({ where: { id: courseId, teacherId: context.teacher.id } })))) {
    throw new Error("You may only mark attendance for assigned courses.");
  }
  const date = new Date(String(formData.get("date")));
  if (!courseId || Number.isNaN(date.getTime())) throw new Error("Select a valid course and date.");
  const entries = Array.from(formData.entries()).filter(([key]) => key.startsWith("student-"));
  for (const [key, value] of entries) {
    const studentId = key.replace("student-", "");
    const enrolled = await prisma.studentCourse.findUnique({ where: { studentId_courseId: { studentId, courseId } } });
    if (!enrolled) throw new Error("Attendance can only be recorded for students enrolled in this course.");
    await prisma.attendance.upsert({
      where: { courseId_studentId_date: { courseId, studentId, date } },
      update: { present: value === "present" },
      create: { courseId, studentId, date, present: value === "present" },
    });
  }
  const courseStudents = await prisma.studentCourse.findMany({
    where: { courseId },
    include: { student: { include: { user: true } } },
  });
  const notices = [];
  for (const { student } of courseStudents) {
    const records = await prisma.attendance.findMany({ where: { courseId, studentId: student.id } });
    const percentage = records.length ? records.filter((record) => record.present).length / records.length * 100 : 100;
    if (percentage < 75) {
      notices.push({
        recipientId: student.userId,
        category: "ATTENDANCE",
        title: "Attendance below 75%",
        message: `Your attendance in ${courseId} is ${percentage.toFixed(1)}%. Please contact your faculty adviser.`,
        href: "/portal/attendance",
        dedupeKey: `attendance-shortage:${courseId}:${student.id}`,
      });
    }
  }
  await createNotifications(notices);
  revalidatePath("/attendance");
}

export async function createExam(formData: FormData) {
  const context = await requireActionRole("ADMIN", "FACULTY");
  const data = z.object({
    studentId: z.string(), courseId: z.string(), examName: z.string().min(2),
    maxMarks: z.coerce.number().positive(), obtained: z.coerce.number().min(0),
  }).parse(Object.fromEntries(formData));
  if (data.obtained > data.maxMarks) throw new Error("Obtained marks cannot exceed maximum marks");
  if (context.role === "FACULTY" && (!context.teacher || !(await prisma.course.findFirst({ where: { id: data.courseId, teacherId: context.teacher.id } })))) {
    throw new Error("You may only enter marks for assigned courses.");
  }
  const enrollment = await prisma.studentCourse.findUnique({ where: { studentId_courseId: { studentId: data.studentId, courseId: data.courseId } } });
  if (!enrollment) throw new Error("The selected student is not enrolled in this course.");
  await prisma.examScore.create({ data });
  revalidatePath("/examinations"); revalidatePath("/faculty/assessment");
}

export async function recordPayment(formData: FormData) {
  await requireActionRole("ADMIN");
  const data = z.object({
    invoiceId: z.string(), amount: z.coerce.number().positive(), method: z.string().min(2), note: z.string().optional(),
  }).parse(Object.fromEntries(formData));
  await prisma.$transaction(async (transaction) => {
    const invoice = await transaction.feeInvoice.findUnique({ where: { id: data.invoiceId } });
    if (!invoice) throw new Error("Fee invoice not found");
    const remaining = invoice.totalFee - invoice.amountPaid;
    if (data.amount > remaining) throw new Error("Payment cannot exceed remaining balance");
    const updated = await transaction.feeInvoice.updateMany({
      where: { id: invoice.id, amountPaid: invoice.amountPaid },
      data: { amountPaid: { increment: data.amount }, status: feeStatus(invoice.totalFee, invoice.amountPaid + data.amount) },
    });
    if (updated.count !== 1) throw new Error("The invoice changed while this payment was being recorded. Reload and try again.");
    await transaction.feePayment.create({ data: { invoiceId: data.invoiceId, amount: data.amount, method: data.method, note: data.note || null } });
  });
  const paidInvoice = await prisma.feeInvoice.findUnique({ where: { id: data.invoiceId }, include: { student: true } });
  if (paidInvoice) {
    await createNotifications([{
      recipientId: paidInvoice.student.userId,
      category: "FEES",
      title: "Fee payment recorded",
      message: `A payment of ${data.amount.toFixed(2)} has been recorded for ${paidInvoice.title}.`,
      href: "/portal/fees",
      dedupeKey: `fee-payment:${data.invoiceId}:${paidInvoice.amountPaid}`,
    }]);
  }
  revalidatePath("/fees"); redirect("/fees");
}

export async function createTimetableEntry(formData: FormData) {
  await requireActionRole("ADMIN");
  const data = z.object({
    courseId: z.string().min(1), teacherId: z.string().min(1),
    dayOfWeek: z.coerce.number().int().min(1).max(5),
    startsAt: z.string().regex(/^\d{2}:\d{2}$/),
    endsAt: z.string().regex(/^\d{2}:\d{2}$/),
    classroom: z.string().trim().min(2),
  }).parse(Object.fromEntries(formData));
  const validTime = (time: string) => {
    const [hour, minute] = time.split(":").map(Number);
    return hour >= 0 && hour <= 23 && minute >= 0 && minute <= 59;
  };
  if (!validTime(data.startsAt) || !validTime(data.endsAt) || data.startsAt >= data.endsAt) throw new Error("Provide valid class times with the end after the start.");
  const overlaps = (entry: { startsAt: string; endsAt: string }) => entry.startsAt < data.endsAt && entry.endsAt > data.startsAt;
  const sameSlot = await prisma.timetableEntry.findMany({
    where: { dayOfWeek: data.dayOfWeek, OR: [{ teacherId: data.teacherId }, { classroom: data.classroom }] },
  });
  if (sameSlot.some(overlaps)) throw new Error("The faculty member or classroom already has a timetable entry during this time.");
  const entry = await prisma.timetableEntry.create({ data });
  const students = await prisma.studentCourse.findMany({ where: { courseId: data.courseId }, include: { student: true } });
  const course = await prisma.course.findUnique({ where: { id: data.courseId } });
  const notices = students.map(({ student }) => ({
    recipientId: student.userId,
    category: "TIMETABLE",
    title: "Timetable published",
    message: `${course?.code ?? "Course"} is scheduled on ${["", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday"][entry.dayOfWeek]} at ${entry.startsAt}.`,
    href: "/portal/timetable",
    dedupeKey: `timetable:${entry.id}:${student.id}`,
  }));
  const teacher = await prisma.teacherProfile.findUnique({ where: { id: data.teacherId }, select: { userId: true } });
  if (teacher) notices.push({
    recipientId: teacher.userId,
    category: "TIMETABLE",
    title: "Timetable entry assigned",
    message: `${course?.code ?? "Course"} is scheduled on ${["", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday"][entry.dayOfWeek]} at ${entry.startsAt}.`,
    href: "/faculty/courses",
    dedupeKey: `timetable-faculty:${entry.id}:${teacher.userId}`,
  });
  await createNotifications(notices);
  revalidatePath("/timetable"); revalidatePath("/portal/timetable"); redirect("/timetable");
}

export async function createExamination(formData: FormData) {
  await requireActionRole("ADMIN");
  const data = z.object({
    courseId: z.string().min(1), title: z.string().trim().min(3), examDate: z.string().min(1),
    session: z.string().trim().min(3), maxMarks: z.coerce.number().positive(),
  }).parse(Object.fromEntries(formData));
  if (Number.isNaN(new Date(data.examDate).getTime())) throw new Error("Provide a valid examination date.");
  await prisma.examination.create({ data: { ...data, examDate: new Date(data.examDate) } });
  revalidatePath("/examinations");
  redirect("/examinations");
}

export async function publishExamination(id: string) {
  await requireActionRole("ADMIN");
  const exam = await prisma.examination.update({ where: { id }, data: { published: true }, include: { course: { include: { students: { include: { student: true } } } } } });
  await createNotifications(exam.course.students.map(({ student }) => ({
    recipientId: student.userId,
    category: "EXAMINATION",
    title: "Examination schedule published",
    message: `${exam.title} is scheduled for ${exam.examDate.toLocaleDateString()}.`,
    href: "/portal/examinations",
    dedupeKey: `exam-schedule:${exam.id}:${student.id}`,
  })));
  revalidatePath("/examinations"); revalidatePath("/portal/examinations"); revalidatePath("/");
}

export async function publishResults(formData: FormData) {
  await requireActionRole("ADMIN");
  const courseId = String(formData.get("courseId"));
  const examName = String(formData.get("examName"));
  if (!courseId || !examName) throw new Error("Course and examination are required.");
  const scores = await prisma.examScore.findMany({
    where: { courseId, examName, published: false },
    include: { student: true, course: true },
  });
  await prisma.examScore.updateMany({ where: { courseId, examName }, data: { published: true } });
  await createNotifications(scores.map((score) => ({
    recipientId: score.student.userId,
    category: "RESULT",
    title: "Results published",
    message: `${examName} results for ${score.course.code} are now available.`,
    href: "/portal/results",
    dedupeKey: `result:${score.id}`,
  })));
  revalidatePath("/examinations"); revalidatePath("/portal/results");
}

export async function createStudentRequest(formData: FormData) {
  const context = await requireActionRole("STUDENT");
  const data = z.object({
    category: z.enum(["Bonafide certificate", "Fee clarification", "Attendance correction", "Academic information", "General enquiry"]),
    subject: z.string().trim().min(4), description: z.string().trim().min(10),
  }).parse(Object.fromEntries(formData));
  if (!context.student) throw new Error("Student profile is not available for this demo account.");
  const count = await prisma.studentRequest.count();
  const request = await prisma.studentRequest.create({
    data: {
      requestNo: `REQ-${new Date().getFullYear()}-${String(count + 1).padStart(4, "0")}-${randomUUID().slice(0, 5).toUpperCase()}`,
      studentId: context.user.id,
      ...data,
    },
  });
  const admins = await prisma.user.findMany({ where: { role: Role.ADMIN } });
  await createNotifications(admins.map((admin) => ({
    recipientId: admin.id,
    category: "REQUEST",
    title: "Student request submitted",
    message: `${context.user.name} submitted ${data.category.toLowerCase()} request ${request.requestNo}.`,
    href: "/requests",
    dedupeKey: `request-submitted:${request.id}:${admin.id}`,
  })));
  revalidatePath("/portal/requests"); revalidatePath("/requests"); redirect("/portal/requests");
}

export async function updateStudentRequest(formData: FormData) {
  await requireActionRole("ADMIN");
  const data = z.object({
    id: z.string().min(1), status: z.enum(["UNDER_REVIEW", "APPROVED", "REJECTED"]),
    response: z.string().trim().min(3),
  }).parse(Object.fromEntries(formData));
  const previous = await prisma.studentRequest.findUnique({ where: { id: data.id } });
  if (!previous) throw new Error("Student request not found.");
  if (previous.status === "SUBMITTED" && data.status !== "UNDER_REVIEW") {
    throw new Error("Move a submitted request to Under Review before approving or rejecting it.");
  }
  if (previous.status !== "SUBMITTED" && previous.status !== "UNDER_REVIEW") {
    throw new Error("Approved or rejected requests are closed.");
  }
  const request = await prisma.studentRequest.update({
    where: { id: data.id },
    data: { status: data.status, response: data.response },
  });
  await createNotifications([{
    recipientId: request.studentId,
    category: "REQUEST",
    title: "Request status updated",
    message: `${request.requestNo} is now ${data.status.replace("_", " ").toLowerCase()}.`,
    href: "/portal/requests",
    dedupeKey: `request-status:${request.id}:${data.status}:${request.updatedAt.toISOString()}`,
  }]);
  revalidatePath("/requests"); revalidatePath("/portal/requests");
}

export async function markNotificationRead(id: string) {
  const context = await requireActionRole("ADMIN", "FACULTY", "STUDENT");
  await prisma.notification.updateMany({ where: { id, recipientId: context.user.id, readAt: null }, data: { readAt: new Date() } });
  revalidatePath("/");
  revalidatePath("/notifications");
  revalidatePath("/portal/notifications");
}

export async function markAllNotificationsRead() {
  const context = await requireActionRole("ADMIN", "FACULTY", "STUDENT");
  await prisma.notification.updateMany({ where: { recipientId: context.user.id, readAt: null }, data: { readAt: new Date() } });
  revalidatePath("/");
  revalidatePath("/notifications");
  revalidatePath("/portal/notifications");
}

export async function deleteTimetableEntry(id: string) {
  await requireActionRole("ADMIN");
  await prisma.timetableEntry.delete({ where: { id } });
  revalidatePath("/timetable");
}

export async function createDepartment(formData: FormData) {
  await requireActionRole("ADMIN");
  const data = z.object({ code: z.string().trim().min(2).max(10), name: z.string().trim().min(3) }).parse(Object.fromEntries(formData));
  await prisma.department.create({ data });
  revalidatePath("/academics");
}

export async function createProgramme(formData: FormData) {
  await requireActionRole("ADMIN");
  const data = z.object({ code: z.string().trim().min(2), name: z.string().trim().min(3), departmentId: z.string().min(1), durationYears: z.coerce.number().int().min(1).max(8) }).parse(Object.fromEntries(formData));
  await prisma.programme.create({ data });
  revalidatePath("/academics");
}

export async function createAcademicYear(formData: FormData) {
  await requireActionRole("ADMIN");
  const data = z.object({
    label: z.string().trim().regex(/^\d{4}-\d{4}$/),
    startsAt: z.string().min(1),
    endsAt: z.string().min(1),
    semesterName: z.string().trim().min(3),
  }).parse(Object.fromEntries(formData));
  const startsAt = new Date(data.startsAt);
  const endsAt = new Date(data.endsAt);
  if (Number.isNaN(startsAt.getTime()) || Number.isNaN(endsAt.getTime()) || startsAt >= endsAt) throw new Error("Provide a valid academic year date range.");
  await prisma.$transaction(async (transaction) => {
    await transaction.academicYear.updateMany({ where: { active: true }, data: { active: false } });
    await transaction.semester.updateMany({ where: { active: true }, data: { active: false } });
    const year = await transaction.academicYear.create({ data: { label: data.label, startsAt, endsAt, active: true } });
    await transaction.semester.create({ data: { academicYearId: year.id, number: 1, name: data.semesterName, active: true } });
  });
  revalidatePath("/academics"); revalidatePath("/");
}

export async function setActiveSemester(id: string) {
  await requireActionRole("ADMIN");
  const semester = await prisma.semester.findUnique({ where: { id } });
  if (!semester) throw new Error("Semester not found.");
  await prisma.$transaction([
    prisma.semester.updateMany({ where: { active: true }, data: { active: false } }),
    prisma.academicYear.updateMany({ where: { active: true }, data: { active: false } }),
    prisma.academicYear.update({ where: { id: semester.academicYearId }, data: { active: true } }),
    prisma.semester.update({ where: { id }, data: { active: true } }),
  ]);
  revalidatePath("/academics"); revalidatePath("/");
}

export async function createSemester(formData: FormData) {
  await requireActionRole("ADMIN");
  const data = z.object({
    academicYearId: z.string().min(1),
    number: z.coerce.number().int().min(1).max(4),
    name: z.string().trim().min(3),
  }).parse(Object.fromEntries(formData));
  await prisma.semester.create({ data });
  revalidatePath("/academics");
}

export async function updateInstitutionSettings(formData: FormData) {
  await requireActionRole("ADMIN");
  const { institutionName } = z.object({ institutionName: z.string().trim().min(2).max(100) }).parse(Object.fromEntries(formData));
  await prisma.institutionSetting.upsert({
    where: { key: "institutionName" },
    update: { value: institutionName },
    create: { key: "institutionName", value: institutionName },
  });
  revalidatePath("/settings");
  revalidatePath("/");
}

export async function issueCertificate(formData: FormData) {
  await requireActionRole("ADMIN");
  const data = z.object({ studentId: z.string().min(1), certificateType: z.string().trim().min(3) }).parse(Object.fromEntries(formData));
  const count = await prisma.certificate.count();
  const certificate = await prisma.certificate.create({
    data: {
      studentId: data.studentId,
      certificateType: data.certificateType,
      certificateNo: `CERT-${new Date().getFullYear()}-${String(count + 1).padStart(4, "0")}-${randomUUID().slice(0, 4).toUpperCase()}`,
    },
  });
  const student = await prisma.studentProfile.findUnique({ where: { id: data.studentId } });
  if (student) {
    await createNotifications([{
      recipientId: student.userId,
      category: "CERTIFICATE",
      title: "Certificate issued",
      message: `A ${data.certificateType.toLowerCase()} has been issued to your student record.`,
      href: "/portal/certificates",
      dedupeKey: `certificate:${certificate.id}`,
    }]);
  }
  revalidatePath("/certificates");
  revalidatePath("/portal/certificates");
}
