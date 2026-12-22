import { redirect } from "next/navigation";
import { getAuthContext, roleHome } from "@/lib/auth";

export const instant = false;

export default async function HomePage() {
  const context = await getAuthContext();
  redirect(context ? roleHome(context.role) : "/login");
}
