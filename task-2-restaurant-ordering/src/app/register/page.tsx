import Image from "next/image";
import Link from "next/link";
import { signUp } from "@/lib/auth-actions";

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return <main className="auth-wrap">
    <aside className="auth-aside"><Link href="/"><Image className="brand" src="/brand/dinedesk-logo-light.svg" alt="DineDesk" width={340} height={92} /></Link><div><div className="eyebrow" style={{ color: "#d8b56e" }}>Good food starts here</div><h1>Your favourite table, just a little closer.</h1><p>Create your account to save your details and follow every order from kitchen to table.</p></div><small>Order · Dine · Enjoy</small></aside>
    <section className="auth-main"><div className="auth-card"><div className="eyebrow">Join us</div><h2>Create account</h2><p>A few details and you’re ready to order.</p>
      {error && <div className="notice" role="alert">{error === "exists" ? "An account with that email already exists." : "Please check your details and try again."}</div>}
      <form action={signUp}>
        <label className="field"><span>Your name</span><input name="name" autoComplete="name" minLength={2} required /></label>
        <label className="field"><span>Email address</span><input type="email" name="email" autoComplete="email" required /></label>
        <label className="field"><span>Password</span><input type="password" name="password" autoComplete="new-password" minLength={10} required /><small>Use at least 10 characters.</small></label>
        <button className="button auth-submit" type="submit">Create account</button>
      </form>
      <div className="auth-foot">Already have an account? <Link className="text-link" href="/login">Sign in</Link></div><Link className="back-home" href="/">← Back to the menu</Link>
    </div></section>
  </main>;
}
