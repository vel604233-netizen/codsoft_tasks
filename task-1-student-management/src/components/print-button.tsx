"use client";

import { Printer } from "lucide-react";

export function PrintButton({ label = "Print document" }: { label?: string }) {
  return <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-2 border border-[#183153] px-3 py-2 text-sm font-medium text-[#183153] print:hidden"><Printer size={15}/>{label}</button>;
}
