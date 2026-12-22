import Link from "next/link";

export default function UnauthorizedPage() {
  return <main className="flex min-h-screen items-center justify-center bg-[#F5F7FA] px-4">
    <section className="max-w-md border border-slate-300 bg-white p-7">
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">EduManage Campus Portal</p>
      <h1 className="mt-3 text-xl font-semibold text-[#202B3C]">Access not permitted</h1>
      <p className="mt-2 text-sm leading-6 text-slate-600">Your account does not have permission to access this portal or module.</p>
      <Link href="/" className="mt-5 inline-block bg-[#183153] px-4 py-2 text-sm font-semibold text-white">Go to my portal</Link>
    </section>
  </main>;
}
