"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { GraduationCap } from "lucide-react";
import { registerAction } from "@/app/auth-actions";

type RegistrationRole = "STUDENT" | "FACULTY";

export function RegistrationForm() {
  const [state, action, pending] = useActionState(registerAction, {});
  const [role, setRole] = useState<RegistrationRole>("STUDENT");
  const input = "mt-1.5 h-10 w-full border border-slate-300 px-3 text-sm focus:outline-2 focus:outline-[#315B85]";

  return <main className="flex min-h-screen items-center justify-center bg-[#F5F7FA] px-4 py-8">
    <section className="w-full max-w-[560px] border border-slate-300 bg-white">
      <header className="border-b border-slate-200 px-7 py-5">
        <div className="flex items-center gap-3"><div className="flex h-10 w-10 items-center justify-center bg-[#183153] text-white"><GraduationCap size={21}/></div><div><div className="text-lg font-bold text-[#183153]">EduManage</div><div className="text-[10px] font-semibold uppercase tracking-[.12em] text-slate-500">Campus Portal</div></div></div>
        <h1 className="mt-6 text-xl font-semibold text-[#202B3C]">Request portal access</h1>
        <p className="mt-1 text-sm text-slate-600">Student and faculty registrations are reviewed by an administrator before access is enabled.</p>
      </header>
      {state.success ? <div className="p-7"><p role="status" className="border-l-2 border-emerald-700 bg-emerald-50 px-3 py-3 text-sm leading-6 text-emerald-900">{state.success}</p><Link href="/login" className="mt-5 inline-block text-sm font-semibold text-[#315B85] hover:underline">Return to sign in</Link></div> : <form action={action} className="grid gap-4 px-7 py-6 sm:grid-cols-2">
        <label className="text-sm font-medium text-slate-700 sm:col-span-2">Account type
          <select name="role" value={role} onChange={(event) => setRole(event.target.value === "FACULTY" ? "FACULTY" : "STUDENT")} className={input}>
            <option value="STUDENT">Student</option><option value="FACULTY">Faculty / Teacher</option>
          </select>
        </label>
        <label className="text-sm font-medium text-slate-700 sm:col-span-2">Full name
          <input name="name" required minLength={2} maxLength={100} autoComplete="name" className={input}/>
        </label>
        <label className="text-sm font-medium text-slate-700 sm:col-span-2">Institutional email
          <input name="email" type="email" required maxLength={254} autoComplete="email" className={input}/>
        </label>
        <label className="text-sm font-medium text-slate-700">Password
          <input name="password" type="password" required minLength={12} maxLength={200} autoComplete="new-password" className={input}/>
        </label>
        <label className="text-sm font-medium text-slate-700">Confirm password
          <input name="confirmPassword" type="password" required maxLength={200} autoComplete="new-password" className={input}/>
        </label>
        <label className="text-sm font-medium text-slate-700">Phone
          <input name="phone" type="tel" required minLength={7} maxLength={30} autoComplete="tel" className={input}/>
        </label>
        <label className="text-sm font-medium text-slate-700">Department
          <input name="department" required minLength={2} maxLength={100} className={input}/>
        </label>
        {role === "STUDENT" ? <>
          <label className="text-sm font-medium text-slate-700">Register number
            <input name="studentId" required minLength={3} maxLength={30} className={input}/>
          </label>
          <label className="text-sm font-medium text-slate-700">Current year
            <select name="year" required className={input}>{[1, 2, 3, 4, 5].map((year) => <option key={year} value={year}>Year {year}</option>)}</select>
          </label>
        </> : <label className="text-sm font-medium text-slate-700 sm:col-span-2">Specialization
          <input name="specialization" required minLength={2} maxLength={100} className={input}/>
        </label>}
        {state.error && <p role="alert" className="border-l-2 border-red-700 bg-red-50 px-3 py-2 text-sm text-red-800 sm:col-span-2">{state.error}</p>}
        <div className="flex items-center justify-between gap-3 border-t border-slate-200 pt-4 sm:col-span-2">
          <Link href="/login" className="text-sm font-medium text-slate-600 hover:underline">Back to sign in</Link>
          <button type="submit" disabled={pending} className="min-h-10 bg-[#183153] px-5 py-2 text-sm font-semibold text-white disabled:cursor-wait disabled:opacity-70">{pending ? "Submitting…" : "Submit for approval"}</button>
        </div>
      </form>}
    </section>
  </main>;
}
