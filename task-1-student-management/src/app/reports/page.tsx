import { prisma } from "@/lib/prisma";
import { DashboardLayout } from "../dashboard-layout";

export const instant = false;
export default async function ReportsPage() {
  const [departments, studentCount, attendance, fees, results] = await Promise.all([
    prisma.studentProfile.groupBy({ by: ["department"], _count: { _all: true }, orderBy: { _count: { department: "desc" } } }),
    prisma.studentProfile.count(),
    prisma.attendance.findMany({ select: { present: true } }),
    prisma.feeInvoice.aggregate({ _sum: { totalFee: true, amountPaid: true } }),
    prisma.examScore.groupBy({ by: ["published"], _count: { _all: true } }),
  ]);
  const attendancePct = attendance.length ? attendance.filter(item => item.present).length / attendance.length * 100 : 0;
  const balance = (fees._sum.totalFee ?? 0) - (fees._sum.amountPaid ?? 0);
  return <DashboardLayout title="Reports" roles={["ADMIN"]}><div className="mb-4 border-b border-slate-300 pb-4"><div className="text-xs uppercase tracking-wide text-slate-500">Institutional reports · 2026–2027</div><h2 className="mt-1 text-xl font-semibold">Academic and finance summary</h2><p className="mt-1 text-sm text-slate-600">Summary figures are calculated from current system records.</p></div><div className="grid gap-5 lg:grid-cols-2"><section className="border border-slate-200 bg-white"><h3 className="border-b border-slate-200 px-4 py-3 text-sm font-semibold">Student distribution by department</h3><table className="w-full text-left text-sm"><thead className="bg-slate-50 text-[11px] uppercase text-slate-500"><tr><th className="px-4 py-2.5">Department</th><th className="px-4 py-2.5 text-right">Students</th><th className="px-4 py-2.5 text-right">Share</th></tr></thead><tbody>{departments.map(({ department, _count }) => <tr key={department} className="border-t border-slate-100"><td className="px-4 py-3">{department}</td><td className="px-4 py-3 text-right tabular-nums">{_count._all}</td><td className="px-4 py-3 text-right tabular-nums">{studentCount ? (_count._all / studentCount * 100).toFixed(1) : "0.0"}%</td></tr>)}</tbody></table></section><section className="border border-slate-200 bg-white"><h3 className="border-b border-slate-200 px-4 py-3 text-sm font-semibold">Academic and finance indicators</h3><dl className="divide-y divide-slate-100">{[["Average recorded attendance", `${attendancePct.toFixed(1)}%`], ["Students on record", studentCount], ["Total tuition billed", `$${(fees._sum.totalFee ?? 0).toLocaleString()}`], ["Outstanding balance", `$${balance.toLocaleString()}`], ["Published examination marks", results.find(row => row.published)?._count._all ?? 0], ["Unpublished examination marks", results.find(row => !row.published)?._count._all ?? 0]].map(([label, value]) => <div key={label} className="flex justify-between px-4 py-3 text-sm"><dt className="text-slate-600">{label}</dt><dd className="font-semibold tabular-nums">{value}</dd></div>)}</dl></section></div></DashboardLayout>;
}
