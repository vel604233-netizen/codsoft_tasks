import Link from "next/link";
import { Plus, Search, Eye } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { DashboardLayout } from "../dashboard-layout";
import { deleteStudent } from "../actions";
import { DeleteButton } from "@/components/delete-button";

export const instant = false;

const PAGE_SIZE = 15;
export default async function StudentsPage({ searchParams }: { searchParams: Promise<{ q?: string; page?: string }> }) {
  const { q = "", page: pageValue = "1" } = await searchParams;
  const parsedPage = Number.parseInt(pageValue, 10);
  const page = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1;
  const where = q ? { OR: [{ studentId: { contains: q } }, { department: { contains: q } }, { user: { name: { contains: q } } }, { user: { email: { contains: q } } }] } : undefined;
  const [students, total] = await Promise.all([prisma.studentProfile.findMany({
    where,
    include: { user: true, programme: true },
    orderBy: { createdAt: "desc" },
    skip: (page - 1) * PAGE_SIZE,
    take: PAGE_SIZE,
  }), prisma.studentProfile.count({ where })]);
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  return (
    <DashboardLayout title="Students" roles={["ADMIN"]}>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div><h2 className="text-xl font-bold text-slate-900">Student Directory</h2><p className="mt-1 text-sm text-slate-500">{total} students found</p></div>
        <Link href="/students/add" className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white"><Plus size={17} /> Add Student</Link>
      </div>
      <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 p-4">
          <form className="relative max-w-md"><Search size={17} className="absolute left-3 top-3 text-slate-400" /><input name="q" defaultValue={q} placeholder="Search name, ID, email, or department..." className="w-full rounded-lg border border-slate-200 py-2.5 pl-10 pr-3 text-sm outline-none focus:border-blue-400" /></form>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left"><thead><tr className="border-b border-slate-100 text-xs uppercase text-slate-400"><th className="px-5 py-3">Student</th><th className="py-3">Programme / department</th><th className="py-3">Year</th><th className="py-3">Phone</th><th className="px-5 py-3 text-right">Actions</th></tr></thead>
            <tbody>{students.map((student) => <tr key={student.id} className="border-b border-slate-50 last:border-0"><td className="px-5 py-4"><div className="flex items-center gap-3"><div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-100 text-xs font-bold text-blue-700">{student.user.name.split(" ").map((n) => n[0]).join("")}</div><div><div className="font-semibold text-slate-900">{student.user.name}</div><div className="text-xs text-slate-400">{student.studentId} · {student.user.email}</div></div></div></td><td className="text-sm text-slate-600"><div>{student.programme?.name ?? "Programme unassigned"}</div><div className="text-xs text-slate-400">{student.department}</div></td><td className="text-sm text-slate-600">Year {student.year}</td><td className="text-sm text-slate-600">{student.phone}</td><td className="px-5"><div className="flex justify-end gap-3"><Link href={`/students/${student.id}`} className="text-slate-500 hover:text-slate-800"><Eye size={17} /></Link><Link href={`/students/${student.id}/edit`} className="text-sm font-medium text-blue-600">Edit</Link><DeleteButton action={deleteStudent.bind(null, student.id)} /></div></td></tr>)}</tbody>
          </table>
          {students.length === 0 && <div className="py-16 text-center text-sm text-slate-500">No students match your search.</div>}
        </div>
        {total > 0 && <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3 text-xs text-slate-500"><span>Showing {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, total)} of {total}</span><div className="flex gap-2"><Link aria-disabled={page <= 1} href={`/students?q=${encodeURIComponent(q)}&page=${Math.max(1, page - 1)}`} className={`border px-3 py-1.5 ${page <= 1 ? "pointer-events-none border-slate-100 text-slate-300" : "border-slate-300 text-slate-700"}`}>Previous</Link><span className="px-2 py-1.5">Page {page} of {totalPages}</span><Link aria-disabled={page >= totalPages} href={`/students?q=${encodeURIComponent(q)}&page=${Math.min(totalPages, page + 1)}`} className={`border px-3 py-1.5 ${page >= totalPages ? "pointer-events-none border-slate-100 text-slate-300" : "border-slate-300 text-slate-700"}`}>Next</Link></div></div>}
      </div>
    </DashboardLayout>
  );
}
