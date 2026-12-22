import { requireRole } from "@/lib/auth";

export const instant = false;

export default async function AdminPortalLayout({ children }: { children: React.ReactNode }) {
  await requireRole("ADMIN");
  return children;
}
