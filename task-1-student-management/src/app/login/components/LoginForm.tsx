"use client";

import { useActionState, useState } from "react";
import { Eye, EyeOff, GraduationCap, LockKeyhole } from "lucide-react";
import Link from "next/link";
import { loginAction } from "@/app/auth-actions";

export function LoginForm() {
  const [state, action, pending] = useActionState(loginAction, {});
  const [visible, setVisible] = useState(false);

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#F5F7FA] px-4 py-10">
      <section className="w-full max-w-[430px] border border-slate-300 bg-white">
        <div className="border-b border-slate-200 px-7 py-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center bg-[#183153] text-white">
              <GraduationCap size={21} />
            </div>
            <div>
              <div className="text-lg font-bold tracking-tight text-[#183153]">
                EduManage
              </div>
              <div className="text-[10px] font-semibold uppercase tracking-[.12em] text-slate-500">
                Campus Portal
              </div>
            </div>
          </div>
          <h1 className="mt-7 text-xl font-semibold text-[#202B3C]">
            Sign in to your account
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Use your institutional email or student register number.
          </p>
        </div>

        <form action={action} className="space-y-4 px-7 py-6">
          <label
            className="block text-sm font-medium text-slate-700"
            htmlFor="identifier"
          >
            <span className="block">Email or register number</span>
            <input
              id="identifier"
              name="identifier"
              type="text"
              autoComplete="username"
              required
              disabled={pending}
              maxLength={254}
              suppressHydrationWarning
              className="mt-1.5 block h-10 w-full border border-slate-300 px-3 text-sm focus:outline-2 focus:outline-[#315B85] disabled:bg-slate-100"
              placeholder="name@edumanage.edu"
            />
          </label>

          <label
            className="block text-sm font-medium text-slate-700"
            htmlFor="password"
          >
            <span className="block">Password</span>
            <span className="relative mt-1.5 block">
              <input
                id="password"
                name="password"
                type={visible ? "text" : "password"}
                autoComplete="current-password"
                required
                disabled={pending}
                maxLength={200}
                suppressHydrationWarning
                className="block h-10 w-full border border-slate-300 px-3 pr-10 text-sm focus:outline-2 focus:outline-[#315B85] disabled:bg-slate-100"
              />
              <button
                type="button"
                disabled={pending}
                onClick={() => setVisible((value) => !value)}
                suppressHydrationWarning
                className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-slate-500 focus:outline-2 focus:outline-[#315B85]"
                aria-label={visible ? "Hide password" : "Show password"}
              >
                {visible ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </span>
          </label>

          <div className="flex items-center justify-between gap-3 text-sm">
            <label className="flex items-center gap-2 text-slate-600">
              <input
                name="rememberMe"
                type="checkbox"
                disabled={pending}
                suppressHydrationWarning
                className="accent-[#183153]"
              />
              <span>Remember me</span>
            </label>
            <Link
              href="/forgot-password"
              className="font-medium text-[#315B85] hover:underline"
            >
              Forgot password?
            </Link>
          </div>

          {state?.error && (
            <p
              role="alert"
              className="border-l-2 border-red-700 bg-red-50 px-3 py-2 text-sm text-red-800"
            >
              {state.error}
            </p>
          )}

          <button
            type="submit"
            disabled={pending}
            suppressHydrationWarning
            className="flex h-10 w-full items-center justify-center gap-2 bg-[#183153] text-sm font-semibold text-white hover:bg-[#24466d] disabled:cursor-wait disabled:opacity-70"
          >
            {pending ? (
              <>
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                Signing in…
              </>
            ) : (
              <>
                <LockKeyhole size={15} />
                Sign In
              </>
            )}
          </button>
        </form>

        <div className="space-y-1 border-t border-slate-200 bg-slate-50 px-7 py-4 text-center">
          <p className="text-sm text-slate-600">
            New student or faculty member?
          </p>
          <Link
            href="/register"
            className="text-sm font-semibold text-[#315B85] hover:underline"
          >
            Request an account
          </Link>
        </div>
      </section>
    </main>
  );
}
