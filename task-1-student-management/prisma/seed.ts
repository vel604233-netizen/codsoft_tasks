import { randomBytes } from "node:crypto";
import { PrismaClient, AccountStatus, PaymentStatus, Role } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function seedDemoAccounts() {
  const [adminHash, facultyHash, studentHash] = await Promise.all([
    bcrypt.hash("Admin@123", 12),
    bcrypt.hash("Faculty@123", 12),
    bcrypt.hash("Student@123", 12),
  ]);
  await prisma.user.upsert({
    where: { email: "admin@edumanage.edu" },
    update: { name: "System Administrator", passwordHash: adminHash, role: Role.ADMIN, active: true, approvalStatus: AccountStatus.ACTIVE },
    create: { name: "System Administrator", email: "admin@edumanage.edu", passwordHash: adminHash, role: Role.ADMIN, active: true, approvalStatus: AccountStatus.ACTIVE },
  });

  let faculty = await prisma.user.findUnique({ where: { email: "faculty@edumanage.edu" }, include: { teacher: true } });
  if (!faculty) {
    const profile = await prisma.teacherProfile.findFirst({ orderBy: { createdAt: "asc" } });
    faculty = profile
      ? await prisma.user.update({
        where: { id: profile.userId },
        data: { name: "Faculty Demo", email: "faculty@edumanage.edu", passwordHash: facultyHash, role: Role.FACULTY, active: true, approvalStatus: AccountStatus.ACTIVE },
        include: { teacher: true },
      })
      : await prisma.user.create({
        data: {
          name: "Faculty Demo", email: "faculty@edumanage.edu", passwordHash: facultyHash, role: Role.FACULTY, active: true, approvalStatus: AccountStatus.ACTIVE,
          teacher: { create: { phone: "+1 555-0100", department: "Computer Science", specialization: "Software Engineering" } },
        },
        include: { teacher: true },
      });
  } else {
    faculty = await prisma.user.update({
      where: { id: faculty.id },
      data: { name: "Faculty Demo", passwordHash: facultyHash, role: Role.FACULTY, active: true, approvalStatus: AccountStatus.ACTIVE },
      include: { teacher: true },
    });
  }
  if (!faculty.teacher) {
    await prisma.teacherProfile.create({
      data: { userId: faculty.id, phone: "+1 555-0100", department: "Computer Science", specialization: "Software Engineering" },
    });
  }

  let student = await prisma.user.findUnique({ where: { email: "student@edumanage.edu" }, include: { student: true } });
  if (!student) {
    const profile = await prisma.studentProfile.findFirst({ orderBy: { createdAt: "asc" } });
    student = profile
      ? await prisma.user.update({
        where: { id: profile.userId },
        data: { name: "Student Demo", email: "student@edumanage.edu", passwordHash: studentHash, role: Role.STUDENT, active: true, approvalStatus: AccountStatus.ACTIVE },
        include: { student: true },
      })
      : await prisma.user.create({
        data: {
          name: "Student Demo", email: "student@edumanage.edu", passwordHash: studentHash, role: Role.STUDENT, active: true, approvalStatus: AccountStatus.ACTIVE,
          student: {
            create: {
              studentId: "EDU-DEMO-001", phone: "+1 555-1000", department: "Computer Science", year: 1,
              enrollmentDate: new Date("2026-08-10"),
            },
          },
        },
        include: { student: true },
      });
  } else {
    student = await prisma.user.update({
      where: { id: student.id },
      data: { name: "Student Demo", passwordHash: studentHash, role: Role.STUDENT, active: true, approvalStatus: AccountStatus.ACTIVE },
      include: { student: true },
    });
  }
  if (!student.student) {
    throw new Error("The demo student account must be connected to a student profile.");
  }

  const demoEmails = ["admin@edumanage.edu", "faculty@edumanage.edu", "student@edumanage.edu"];
  const legacyUsers = await prisma.user.findMany({ where: { email: { notIn: demoEmails } } });
  for (const user of legacyUsers) {
    let hasLegacyPassword = false;
    for (const oldPassword of ["demo123", "student123", "teacher123"]) {
      if (await bcrypt.compare(oldPassword, user.passwordHash)) {
        hasLegacyPassword = true;
        break;
      }
    }
    if (hasLegacyPassword) {
      await prisma.user.update({
        where: { id: user.id },
        data: { passwordHash: await bcrypt.hash(randomBytes(32).toString("base64url"), 12) },
      });
    }
  }
  console.log("Created or updated the three local demonstration accounts with bcrypt password hashes.");
}

async function seedAcademicSupport() {
  const departmentRows = [
    ["CSE", "Computer Science"],
    ["MAT", "Mathematics"],
    ["BUS", "Business"],
    ["PHY", "Physics"],
  ] as const;
  const departments = [];
  for (const [code, name] of departmentRows) {
    departments.push(await prisma.department.upsert({ where: { code }, update: { name }, create: { code, name } }));
  }
  for (const department of departments) {
    await prisma.programme.upsert({
      where: { code: `BSC-${department.code}` },
      update: { name: `BSc ${department.name}`, departmentId: department.id },
      create: { code: `BSC-${department.code}`, name: `BSc ${department.name}`, departmentId: department.id, durationYears: 4 },
    });
  }
  const programmeRows = await prisma.programme.findMany({ include: { department: true } });
  const studentsToAssign = await prisma.studentProfile.findMany({ where: { programmeId: null } });
  for (const student of studentsToAssign) {
    const programme = programmeRows.find((row) => row.department.name === student.department);
    if (programme) await prisma.studentProfile.update({ where: { id: student.id }, data: { programmeId: programme.id } });
  }
  const academicYear = await prisma.academicYear.upsert({
    where: { label: "2026-2027" },
    update: { active: true },
    create: { label: "2026-2027", startsAt: new Date("2026-08-01"), endsAt: new Date("2027-07-31"), active: true },
  });
  await prisma.semester.upsert({
    where: { academicYearId_number: { academicYearId: academicYear.id, number: 1 } },
    update: { active: true },
    create: { academicYearId: academicYear.id, number: 1, name: "Semester I", active: true },
  });
  await prisma.semester.upsert({
    where: { academicYearId_number: { academicYearId: academicYear.id, number: 2 } },
    update: { active: false },
    create: { academicYearId: academicYear.id, number: 2, name: "Semester II", active: false },
  });

  const courses = await prisma.course.findMany({ include: { teacher: true } });
  const existingTimetable = await prisma.timetableEntry.count();
  if (!existingTimetable) {
    for (let i = 0; i < courses.length; i++) {
      const course = courses[i];
      if (!course.teacherId) continue;
      const startHour = 9 + (i % 3) * 2;
      await prisma.timetableEntry.create({
        data: {
          courseId: course.id,
          teacherId: course.teacherId,
          dayOfWeek: i % 5 + 1,
          startsAt: `${String(startHour).padStart(2, "0")}:00`,
          endsAt: `${String(startHour + 1).padStart(2, "0")}:00`,
          classroom: `Block ${String.fromCharCode(65 + (i % 3))}-${101 + i}`,
        },
      });
    }
  }

  const exams = await prisma.examination.count();
  if (!exams) {
    for (let i = 0; i < Math.min(courses.length, 4); i++) {
      const course = courses[i];
      await prisma.examination.create({
        data: {
          courseId: course.id,
          title: "End Semester Examination",
          examDate: new Date(2027, 0, 12 + i),
          session: i % 2 === 0 ? "09:30 - 12:30" : "13:30 - 16:30",
          maxMarks: 100,
          published: true,
        },
      });
    }
  }
  const scoreCount = await prisma.examScore.count();
  const visibleScoreCount = await prisma.examScore.count({ where: { published: true } });
  if (scoreCount === 18 && visibleScoreCount === 0) {
    await prisma.examScore.updateMany({
      where: { examName: { in: ["Midterm Examination", "Final Examination"] } },
      data: { published: true },
    });
  }
}

async function main() {
  const existingStudents = await prisma.studentProfile.count();
  if (existingStudents > 0) {
    await seedAcademicSupport();
    await seedDemoAccounts();
    console.log("Existing student records preserved; missing academic support data added.");
    return;
  }

  const password = await bcrypt.hash("demo123", 10);
  await prisma.user.create({
    data: { name: "System Administrator", email: "admin@edumanage.edu", passwordHash: password, role: Role.ADMIN },
  });

  const teacherNames = [
    ["Dr. Maya Patel", "maya.patel@edumanage.edu", "Computer Science", "Software Engineering"],
    ["Prof. Daniel Kim", "daniel.kim@edumanage.edu", "Mathematics", "Applied Mathematics"],
    ["Dr. Sarah Williams", "sarah.williams@edumanage.edu", "Computer Science", "Artificial Intelligence"],
    ["Prof. James Wilson", "james.wilson@edumanage.edu", "Business", "Finance"],
    ["Dr. Anita Rao", "anita.rao@edumanage.edu", "Physics", "Quantum Physics"],
  ];
  const teachers = [];
  for (let i = 0; i < teacherNames.length; i++) {
    const [name, email, department, specialization] = teacherNames[i];
    teachers.push(await prisma.teacherProfile.create({
      data: {
        phone: `+1 555-010${i}`,
        department,
        specialization,
        user: { create: { name, email, passwordHash: password, role: Role.FACULTY } },
      },
    }));
  }

  const courseData = [
    ["CS101", "Introduction to Programming", "Computer Science", 4, 0],
    ["CS204", "Data Structures", "Computer Science", 4, 0],
    ["CS301", "Artificial Intelligence", "Computer Science", 3, 2],
    ["MAT201", "Discrete Mathematics", "Mathematics", 3, 1],
    ["BUS210", "Business Analytics", "Business", 3, 3],
    ["PHY102", "Physics II", "Physics", 4, 4],
  ];
  const courses = [];
  for (const [code, name, department, credits, teacherIndex] of courseData) {
    courses.push(await prisma.course.create({
      data: { code: String(code), name: String(name), department: String(department), credits: Number(credits), teacherId: teachers[Number(teacherIndex)].id },
    }));
  }

  const firstNames = ["Aarav", "Mia", "Leo", "Sophia", "Ethan", "Olivia", "Noah", "Amelia"];
  const lastNames = ["Sharma", "Johnson", "Brown", "Martinez", "Clark", "Wilson", "Davis", "Taylor"];
  const departments = ["Computer Science", "Mathematics", "Business", "Physics", "Computer Science", "Mathematics", "Business", "Computer Science"];
  const students = [];
  for (let i = 0; i < firstNames.length; i++) {
    const name = `${firstNames[i]} ${lastNames[i]}`;
    const student = await prisma.studentProfile.create({
      data: {
        studentId: `EDU-2026-${String(i + 1).padStart(3, "0")}`,
        phone: `+1 555-100${i}`,
        department: departments[i],
        year: (i % 4) + 1,
        enrollmentDate: new Date(2026, 7 - (i % 3), 10 + i),
        user: { create: { name, email: `${firstNames[i]}.${lastNames[i]}@student.edumanage.edu`.toLowerCase(), passwordHash: password, role: Role.STUDENT } },
      },
    });
    students.push(student);
  }

  for (let i = 0; i < students.length; i++) {
    for (let c = 0; c < 3; c++) {
      const course = courses[(i + c) % courses.length];
      await prisma.studentCourse.create({ data: { studentId: students[i].id, courseId: course.id } });
    }
  }

  for (let i = 0; i < courses.length; i++) {
    const enrolled = await prisma.studentCourse.findMany({ where: { courseId: courses[i].id } });
    for (let day = 1; day <= 12; day++) {
      for (const enrollment of enrolled) {
        await prisma.attendance.create({
          data: { courseId: courses[i].id, studentId: enrollment.studentId, date: new Date(2026, 11, day), present: (day + i + Number(enrollment.studentId.slice(-1))) % 5 !== 0 },
        });
      }
    }
  }

  for (let i = 0; i < 18; i++) {
    const student = students[i % students.length];
    const course = courses[i % courses.length];
    const obtained = 58 + ((i * 7) % 38);
    await prisma.examScore.create({
      data: { studentId: student.id, courseId: course.id, examName: i % 2 === 0 ? "Midterm Examination" : "Final Examination", maxMarks: 100, obtained },
    });
  }

  for (let i = 0; i < students.length; i++) {
    const total = 3600 + (i % 3) * 600;
    const paid = i % 4 === 0 ? total : i % 4 === 1 ? Math.round(total * 0.65) : i % 4 === 2 ? Math.round(total * 0.25) : 0;
    const status: PaymentStatus = paid === total ? "PAID" : paid > 0 ? "PARTIAL" : "UNPAID";
    const invoice = await prisma.feeInvoice.create({
      data: { studentId: students[i].id, title: "Academic Year 2026-27 Tuition", totalFee: total, amountPaid: paid, status, dueDate: new Date(2027, 0, 15) },
    });
    if (paid > 0) {
      await prisma.feePayment.create({ data: { invoiceId: invoice.id, amount: paid, method: "Bank Transfer", note: "Seeded payment" } });
    }
  }

  await seedAcademicSupport();
  await seedDemoAccounts();
  console.log("Seed completed: 8 students, 5 teachers, 6 courses");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
