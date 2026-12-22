import { AccountStatus } from "@prisma/client";
import { DashboardLayout } from "@/app/dashboard-layout";
import { reviewAccountRegistration } from "@/app/auth-actions";
import { prisma } from "@/lib/prisma";

export const instant = false;

export default async function AccountApprovalsPage() {
  const registrations = await prisma.user.findMany({
    where: { approvalStatus: AccountStatus.PENDING, active: false, role: { in: ["STUDENT", "FACULTY"] } },
    include: { student: true, teacher: true },
    orderBy: { createdAt: "asc" },
  });
  return <DashboardLayout title="Account Approvals" roles={["ADMIN"]}>
    <div className="mb-5 border-b border-slate-300 pb-4"><div className="text-xs uppercase tracking-wide text-slate-500">Administration · Access control</div><h2 className="mt-1 text-xl font-semibold text-[#202B3C]">Registration approvals</h2><p className="mt-1 text-sm text-slate-600">New student and faculty accounts remain inactive until an administrator approves them.</p></div>
    <div className="overflow-x-auto border border-slate-200 bg-white">
      <table className="w-full min-w-[760px] text-left text-sm">
        <thead className="bg-slate-50 text-[11px] uppercase tracking-wide text-slate-500"><tr><th className="px-4 py-3">Applicant</th><th className="px-4 py-3">Role / reference</th><th className="px-4 py-3">Department</th><th className="px-4 py-3">Submitted</th><th className="px-4 py-3 text-right">Review</th></tr></thead>
        <tbody>{registrations.map((user) => {
          const roleLabel = user.role === "STUDENT" ? "Student" : "Faculty";
          const reference = user.student?.studentId ?? user.teacher?.specialization ?? "Profile not found";
          const department = user.student?.department ?? user.teacher?.department ?? "—";
          return <tr key={user.id} className="border-t border-slate-100">
            <td className="px-4 py-3"><div className="font-medium text-slate-800">{user.name}</div><div className="text-xs text-slate-500">{user.email}</div></td>
            <td className="px-4 py-3"><div>{roleLabel}</div><div className="text-xs text-slate-500">{reference}{user.student ? ` · Year ${user.student.year}` : ""}</div></td>
            <td className="px-4 py-3">{department}</td>
            <td className="px-4 py-3 text-xs text-slate-600">{user.createdAt.toLocaleString()}</td>
            <td className="px-4 py-3"><div className="flex justify-end gap-2">
              <form action={reviewAccountRegistration}><input type="hidden" name="userId" value={user.id}/><input type="hidden" name="decision" value="APPROVE"/><button className="border border-emerald-700 px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-50">Approve</button></form>
              <form action={reviewAccountRegistration}><input type="hidden" name="userId" value={user.id}/><input type="hidden" name="decision" value="REJECT"/><button className="border border-red-700 px-3 py-1.5 text-xs font-semibold text-red-800 hover:bg-red-50">Reject</button></form>
            </div></td>
          </tr>;
        })}</tbody>
      </table>
      {!registrations.length && <p className="px-4 py-10 text-center text-sm text-slate-500">There are no registrations awaiting review.</p>}
    </div>
  </DashboardLayout>;
}
