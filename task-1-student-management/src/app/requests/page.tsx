import { prisma } from "@/lib/prisma";
import { DashboardLayout } from "../dashboard-layout";
import { updateStudentRequest } from "../actions";

export const instant = false;
export default async function RequestsPage() {
  const requests = await prisma.studentRequest.findMany({
    include: { student: { include: { student: true } } },
    orderBy: [{ status: "asc" }, { createdAt: "desc" }],
  });
  return <DashboardLayout title="Student Services" roles={["ADMIN"]}>
    <div className="mb-4 border-b border-slate-300 pb-4"><div className="text-xs uppercase tracking-wide text-slate-500">Administration · Student services</div><h2 className="mt-1 text-xl font-semibold">Request review queue</h2><p className="mt-1 text-sm text-slate-600">{requests.filter(request => request.status === "SUBMITTED" || request.status === "UNDER_REVIEW").length} requests require attention</p></div>
    <div className="overflow-x-auto border border-slate-200 bg-white"><table className="w-full min-w-[840px] text-left text-sm"><thead className="bg-slate-50 text-[11px] uppercase tracking-wide text-slate-500"><tr><th className="px-4 py-3">Request no.</th><th className="px-4 py-3">Student</th><th className="px-4 py-3">Request</th><th className="px-4 py-3">Submitted</th><th className="px-4 py-3">Status / response</th></tr></thead><tbody>
      {requests.map((request) => <tr key={request.id} className="border-t border-slate-200 align-top"><td className="px-4 py-3 font-medium tabular-nums">{request.requestNo}</td><td className="px-4 py-3"><div className="font-medium">{request.student.name}</div><div className="text-xs text-slate-500">{request.student.student?.studentId ?? request.student.email}</div></td><td className="max-w-xs px-4 py-3"><div className="font-medium">{request.category}: {request.subject}</div><p className="mt-1 text-xs leading-5 text-slate-600">{request.description}</p></td><td className="whitespace-nowrap px-4 py-3 text-xs text-slate-600">{request.createdAt.toLocaleDateString()}</td><td className="min-w-60 px-4 py-3">
        <span className={`inline-block border px-2 py-1 text-[10px] font-semibold uppercase ${request.status === "APPROVED" ? "border-emerald-200 text-emerald-800" : request.status === "REJECTED" ? "border-red-200 text-red-800" : "border-amber-200 text-amber-800"}`}>{request.status.replace("_", " ")}</span>
        {request.status !== "APPROVED" && request.status !== "REJECTED" && <form action={updateStudentRequest} className="mt-2 space-y-2"><input type="hidden" name="id" value={request.id}/><select name="status" defaultValue={request.status === "SUBMITTED" ? "UNDER_REVIEW" : "APPROVED"} className="h-8 w-full border border-slate-300 px-2 text-xs">{request.status === "SUBMITTED" ? <option value="UNDER_REVIEW">Move to Under Review</option> : <><option value="APPROVED">Approve</option><option value="REJECTED">Reject</option></>}</select><textarea name="response" required minLength={3} defaultValue={request.response ?? (request.status === "SUBMITTED" ? "Review commenced." : "")} placeholder="Response to student" className="w-full border border-slate-300 p-2 text-xs"/><button className="border border-[#183153] px-3 py-1.5 text-xs font-semibold text-[#183153]">Update request</button></form>}
        {request.response && (request.status === "APPROVED" || request.status === "REJECTED") && <p className="mt-2 text-xs text-slate-600">{request.response}</p>}
      </td></tr>)}
    </tbody></table>{!requests.length && <p className="px-4 py-10 text-sm text-slate-500">No student requests have been submitted.</p>}</div>
  </DashboardLayout>;
}
