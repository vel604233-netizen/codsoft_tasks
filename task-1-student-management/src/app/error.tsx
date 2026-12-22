"use client";

import { useEffect } from "react";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return <main className="flex min-h-screen items-center justify-center bg-[#F5F7FA] p-5"><section className="w-full max-w-lg border border-slate-300 bg-white p-6"><div className="text-xs font-semibold uppercase tracking-wide text-red-700">Request could not be completed</div><h1 className="mt-2 text-lg font-semibold text-[#202B3C]">Please review the operation</h1><p className="mt-2 break-words text-sm text-slate-600">{error.message || "An unexpected application error occurred."}</p><button onClick={reset} className="mt-5 bg-[#183153] px-4 py-2 text-sm font-medium text-white">Try again</button></section></main>;
}
