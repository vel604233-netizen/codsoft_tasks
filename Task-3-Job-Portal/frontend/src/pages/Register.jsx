
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  BriefcaseBusiness,
  UserRound,
  Mail,
  LockKeyhole,
  ShieldCheck,
  ArrowLeft,
} from "lucide-react";
import { api } from "../services/api";

export default function Register() {
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    role: "CANDIDATE",
  });

  const [otp, setOtp] = useState("");
  const [pendingEmail, setPendingEmail] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();

  const handleRegister = async (event) => {
    event.preventDefault();
    setError("");
    setMessage("");
    setLoading(true);

    try {
      const data = await api.register({
        ...form,
        name: form.name.trim(),
        email: form.email.trim().toLowerCase(),
      });

      setPendingEmail(data.email);
      setMessage(data.message);
    } catch (err) {
      setError(err.message || "Unable to create account.");
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async (event) => {
    event.preventDefault();
    setError("");
    setMessage("");
    setLoading(true);

    try {
      const data = await api.verifyEmailOtp({
        email: pendingEmail,
        otp,
      });

      navigate("/login", {
        state: { message: data.message },
      });
    } catch (err) {
      setError(err.message || "OTP verification failed.");
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setError("");
    setMessage("");
    setLoading(true);

    try {
      const data = await api.resendEmailOtp({
        email: pendingEmail,
      });

      setMessage(data.message);
      setOtp("");
    } catch (err) {
      setError(err.message || "Unable to resend OTP.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="auth-page">
      <div className="auth-card">

        <Link to="/" className="brand auth-brand">
          <span className="brand-icon">
            <BriefcaseBusiness size={21} />
          </span>
          <span>
            Career<span className="brand-highlight">Hub</span>
          </span>
        </Link>

        {!pendingEmail ? (
          <>
            <span className="section-kicker">JOIN CAREERHUB</span>
            <h1>Create your account</h1>
            <p className="auth-subtitle">
              Start your professional journey with CareerHub.
            </p>

            <form onSubmit={handleRegister} className="form-stack">

              <label>Full name</label>
              <div className="input-wrap">
                <UserRound size={18} />
                <input
                  required
                  maxLength={100}
                  placeholder="Your full name"
                  value={form.name}
                  onChange={(e) =>
                    setForm({ ...form, name: e.target.value })
                  }
                />
              </div>

              <label>Email address</label>
              <div className="input-wrap">
                <Mail size={18} />
                <input
                  type="email"
                  required
                  placeholder="you@example.com"
                  value={form.email}
                  onChange={(e) =>
                    setForm({ ...form, email: e.target.value })
                  }
                />
              </div>

              <label>Password</label>
              <div className="input-wrap">
                <LockKeyhole size={18} />
                <input
                  type="password"
                  minLength={6}
                  required
                  placeholder="At least 6 characters"
                  value={form.password}
                  onChange={(e) =>
                    setForm({ ...form, password: e.target.value })
                  }
                />
              </div>

              <label>Account type</label>
              <select
                className="form-select"
                value={form.role}
                onChange={(e) =>
                  setForm({ ...form, role: e.target.value })
                }
              >
                <option value="CANDIDATE">
                  I'm looking for a job
                </option>
                <option value="RECRUITER">
                  I'm hiring talent
                </option>
              </select>

              {error && (
                <div className="notice error-state">{error}</div>
              )}

              <button
                className="btn btn-primary full-width"
                disabled={loading}
              >
                {loading ? "Creating account..." : "Create account"}
              </button>
            </form>

            <p className="auth-switch">
              Already registered? <Link to="/login">Sign in</Link>
            </p>
          </>
        ) : (
          <>
            <div className="brand-icon">
              <ShieldCheck size={26} />
            </div>

            <span className="section-kicker">EMAIL VERIFICATION</span>
            <h1>Verify your email</h1>

            <p className="auth-subtitle">
              We've sent a six-digit verification code to:
            </p>

            <p><strong>{pendingEmail}</strong></p>

            <form onSubmit={handleVerify} className="form-stack">
              <label>Enter verification code</label>

              <div className="input-wrap">
                <ShieldCheck size={18} />
                <input
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  pattern="[0-9]{6}"
                  required
                  placeholder="000000"
                  value={otp}
                  onChange={(e) =>
                    setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))
                  }
                />
              </div>

              {message && (
                <div className="notice">{message}</div>
              )}

              {error && (
                <div className="notice error-state">{error}</div>
              )}

              <button
                className="btn btn-primary full-width"
                disabled={loading || otp.length !== 6}
              >
                {loading ? "Verifying..." : "Verify email"}
              </button>
            </form>

            <button
              type="button"
              className="btn btn-secondary full-width"
              disabled={loading}
              onClick={handleResend}
            >
              Resend OTP
            </button>

            <button
              type="button"
              className="auth-switch"
              onClick={() => {
                setPendingEmail("");
                setOtp("");
                setError("");
                setMessage("");
              }}
            >
              <ArrowLeft size={15} /> Back to registration
            </button>
          </>
        )}

      </div>
    </main>
  );
}
