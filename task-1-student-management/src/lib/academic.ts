import type { PaymentStatus } from "@prisma/client";

export function attendancePercentage(present: number, total: number) {
  return total > 0 ? (present / total) * 100 : 0;
}

export function gradeForPercentage(percentage: number) {
  if (percentage >= 90) return "A+";
  if (percentage >= 80) return "A";
  if (percentage >= 70) return "B";
  if (percentage >= 60) return "C";
  if (percentage >= 50) return "D";
  return "F";
}

export function feeStatus(total: number, paid: number): PaymentStatus {
  if (paid >= total) return "PAID";
  return paid > 0 ? "PARTIAL" : "UNPAID";
}

export function hallTicketEligibility({
  attendanceByCourse,
  outstandingBalance,
  hasPublishedExamination,
}: {
  attendanceByCourse: { present: number; total: number }[];
  outstandingBalance: number;
  hasPublishedExamination: boolean;
}) {
  const attendanceEligible = attendanceByCourse.length > 0
    && attendanceByCourse.every(({ present, total }) => total > 0 && attendancePercentage(present, total) >= 75);
  const feesEligible = outstandingBalance <= 0;
  const eligible = attendanceEligible && feesEligible && hasPublishedExamination;
  return { eligible, attendanceEligible, feesEligible, hasPublishedExamination };
}
