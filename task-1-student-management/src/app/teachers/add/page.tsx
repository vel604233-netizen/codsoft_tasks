import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { DashboardLayout } from "../../dashboard-layout";
import { createTeacher } from "../../actions";

export const instant = false;

export default function AddTeacherPage() {
  const input = "mt-1 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-400";
  return <DashboardLayout title="Add Faculty" roles={["ADMIN"]}><div className="mx-auto max-w-3xl"><Link href="/admin/faculty" className="mb-4 flex items-center gap-2 text-sm font-semibold text-slate-500"><ArrowLeft size={16}/> Back</Link><div className="rounded-xl border border-slate-200 bg-white p-6"><h2 className="mb-6 text-lg font-bold">Faculty Information</h2><form action={createTeacher} className="grid gap-5 sm:grid-cols-2"><label className="text-sm font-semibold">Full name<input name="name" required className={input}/></label><label className="text-sm font-semibold">Email<input name="email" type="email" required className={input}/></label><label className="text-sm font-semibold">Initial password<input name="password" type="password" required minLength={12} autoComplete="new-password" className={input}/></label><label className="text-sm font-semibold">Phone<input name="phone" required className={input}/></label><label className="text-sm font-semibold">Department<input name="department" required className={input}/></label><label className="text-sm font-semibold sm:col-span-2">Specialization<input name="specialization" required className={input}/></label><div className="flex justify-end gap-3 sm:col-span-2"><Link href="/admin/faculty" className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600">Cancel</Link><button className="rounded-lg bg-[#183153] px-5 py-2.5 text-sm font-semibold text-white">Save Faculty</button></div></form></div></div></DashboardLayout>;
}
