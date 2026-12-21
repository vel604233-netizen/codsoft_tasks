
import { Link } from "react-router-dom";
import { BriefcaseBusiness, CodeXml, Users } from "lucide-react";

export default function Footer() {
  return (
    <footer className="footer">
      <div className="footer-inner">
        <div>
          <Link to="/" className="brand footer-brand">
            <span className="brand-icon">
              <BriefcaseBusiness size={20} />
            </span>
            <span>
              Career<span className="brand-highlight">Hub</span>
            </span>
          </Link>
          <p>Connecting ambitious talent with opportunities that matter.</p>
        </div>

        <div className="footer-links">
          <Link to="/jobs">Explore jobs</Link>
          <Link to="/register">Create account</Link>
          <Link to="/login">Sign in</Link>
        </div>

        <div className="footer-social">
          <a
            href="https://github.com"
            target="_blank"
            rel="noreferrer"
            aria-label="GitHub"
          >
            <CodeXml size={19} />
          </a>

          <a
            href="https://linkedin.com"
            target="_blank"
            rel="noreferrer"
            aria-label="LinkedIn"
          >
            <Users size={19} />
          </a>
        </div>
      </div>

      <div className="footer-bottom">
        © {new Date().getFullYear()} CareerHub. Built for opportunities.
      </div>
    </footer>
  );
}
