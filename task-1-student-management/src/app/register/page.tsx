import { redirect } from "next/navigation";
import { RegistrationForm } from "../../components/registration-form";
import { getAuthContext, roleHome } from "@/lib/auth";

export const instant = false;

export default async function RegisterPage() {
  const context = await getAuthContext();
  if (context) redirect(roleHome(context.user.role));
  return <RegistrationForm/>;
}
