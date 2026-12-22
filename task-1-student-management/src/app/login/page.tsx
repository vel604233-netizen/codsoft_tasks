import { redirect } from "next/navigation";
import { LoginForm } from "./components/LoginForm";
import { getAuthContext, roleHome } from "@/lib/auth";

export const instant = false;

export default async function LoginPage() {
  const context = await getAuthContext();
  if (context) {
    redirect(roleHome(context.user.role));
  }

  return <LoginForm />;
}
