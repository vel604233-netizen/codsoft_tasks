import { requireRole } from "@/lib/auth";

export const instant = false;

export default async function FacultyPortalLayout({ children }: { children: React.ReactNode }) {
  await requireRole("FACULTY");
  return children;
}
