import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { BriefcaseBusiness, LockKeyhole, Mail } from "lucide-react";
import { api } from "../services/api";
import { useAuth } from "../context/AuthContext";

export default function Login() {
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (event) => {
  event.preventDefault();
  setError("");
  setLoading(true);

  try {
    const data = await api.login({
      email: form.email.trim().toLowerCase(),
      password: form.password,
    });

    login(data);

    if (data.role === "RECRUITER") {
      navigate("/recruiter");
    } else {
      navigate("/candidate");
    }
  } catch (err) {
    setError(err.message || "Login failed. Please check your details.");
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
          <span>Career<span className="brand-highlight">Hub</span></span>
        </Link>

        <span className="section-kicker">WELCOME BACK</span>
        <h1>Sign in to your account</h1>
        <p className="auth-subtitle">
          Continue your journey with CareerHub.
        </p>

        <form onSubmit={handleSubmit} className="form-stack">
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
              required
              placeholder="Enter your password"
              value={form.password}
              onChange={(e) =>
                setForm({ ...form, password: e.target.value })
              }
            />
          </div>

          {error && <div className="notice error-state">{error}</div>}

          <button
            type="submit"
            className="btn btn-primary full-width"
            disabled={loading}
          >
            {loading ? "Signing in..." : "Sign in"}
          </button>
        </form>

        <p className="auth-switch">
          Don't have an account? <Link to="/register">Create one</Link>
        </p>
      </div>
    </main>
  );
}