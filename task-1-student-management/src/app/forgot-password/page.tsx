"use client";

import Link from "next/link";
import { useActionState } from "react";
import { passwordResetRequest } from "@/app/auth-actions";

export default function ForgotPasswordPage() {
  const [state, action, pending] = useActionState(passwordResetRequest, {});
  return <main className="flex min-h-screen items-center justify-center bg-[#F5F7FA] px-4 py-10">
    <section className="w-full max-w-[430px] border border-slate-300 bg-white p-7">
      <div className="text-lg font-bold text-[#183153]">EduManage <span className="text-sm font-normal text-slate-500">Campus Portal</span></div>
      <h1 className="mt-7 text-xl font-semibold text-[#202B3C]">Password assistance</h1>
      <p className="mt-2 text-sm leading-6 text-slate-600">Password reset email delivery has not been configured for this local demonstration. Contact your portal administrator to reset your account.</p>
      <form action={action} className="mt-5 space-y-3">
        <label htmlFor="reset-email" className="block text-sm font-medium text-slate-700">Institutional email
          <input id="reset-email" name="email" type="email" autoComplete="email" required className="mt-1.5 h-10 w-full border border-slate-300 px-3 text-sm focus:outline-2 focus:outline-[#315B85]"/>
        </label>
        <button disabled={pending} className="h-10 w-full bg-[#183153] text-sm font-semibold text-white disabled:opacity-70">{pending ? "Submitting…" : "Request password help"}</button>
        {state.error && <p role="status" className="border-l-2 border-amber-700 bg-amber-50 px-3 py-2 text-sm text-amber-900">{state.error}</p>}
      </form>
      <Link href="/login" className="mt-5 inline-block text-sm font-medium text-[#315B85] hover:underline">Return to sign in</Link>
    </section>
  </main>;
}
