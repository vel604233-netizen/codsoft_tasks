import Image from "next/image";
import Link from "next/link";
import { signIn } from "@/lib/auth-actions";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const params = await searchParams;
  return <main className="auth-wrap">
    <aside className="auth-aside"><Link href="/"><Image className="brand" src="/brand/dinedesk-logo-light.svg" alt="DineDesk" width={340} height={92} /></Link><div><div className="eyebrow" style={{ color: "#d8b56e" }}>Order · Dine · Enjoy</div><h1>Come as you are. We’ll save you a seat.</h1><p>Sign in to order your favourites, keep track of a table reservation, or see what’s cooking.</p></div><small>Chennai, Tamil Nadu</small></aside>
    <section className="auth-main"><div className="auth-card"><div className="eyebrow">Welcome back</div><h2>Sign in</h2><p>Use your account details to continue.</p>
      {params.error && <div className="notice" role="alert">We couldn’t sign you in with those details. Please try again.</div>}
      <form action={signIn}>
        <label className="field"><span>Email address</span><input type="email" name="email" autoComplete="email" required /></label>
        <label className="field"><span>Password</span><input type="password" name="password" autoComplete="current-password" required /></label>
        <input type="hidden" name="next" value={params.next ?? ""} />
        <button className="button auth-submit" type="submit">Sign in</button>
      </form>
      <div className="auth-foot">New to DineDesk? <Link className="text-link" href="/register">Create an account</Link></div>
      <Link className="back-home" href="/">← Back to the menu</Link>
    </div></section>
  </main>;
}
