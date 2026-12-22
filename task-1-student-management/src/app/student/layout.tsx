import { requireRole } from "@/lib/auth";

export const instant = false;

export default async function StudentPortalLayout({ children }: { children: React.ReactNode }) {
  await requireRole("STUDENT");
  return children;
}
