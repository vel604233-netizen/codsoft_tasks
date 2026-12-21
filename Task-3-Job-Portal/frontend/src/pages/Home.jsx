
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight, Search, Building2, Users, TrendingUp,
  ShieldCheck, Sparkles, BriefcaseBusiness
} from "lucide-react";
import { api } from "../services/api";
import JobCard from "../components/JobCard";
import SearchBar from "../components/SearchBar";

export default function Home() {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    api.getJobs()
      .then((data) => setJobs(Array.isArray(data) ? data.slice(0, 3) : []))
      .catch(() => setJobs([]))
      .finally(() => setLoading(false));
  }, []);

  const searchJobs = (keyword) => {
    navigate(`/jobs${keyword ? `?keyword=${encodeURIComponent(keyword)}` : ""}`);
  };

  return (
    <main>
      <section className="hero">
        <div className="hero-glow glow-one" />
        <div className="hero-glow glow-two" />

        <div className="container hero-content">
          <div className="hero-copy">
            <div className="eyebrow">
              <Sparkles size={15} /> YOUR NEXT CHAPTER STARTS HERE
            </div>

            <h1>
              Find work that
              <span> moves you forward.</span>
            </h1>

            <p>
              Discover meaningful opportunities, showcase your strengths,
              and connect with companies building the future.
            </p>

            <SearchBar onSearch={searchJobs} />

            <div className="hero-trust">
              <span><ShieldCheck size={16} /> Simple applications</span>
              <span><Users size={16} /> Candidate-first experience</span>
            </div>
          </div>

          <div className="hero-visual">
            <div className="hero-visual-card">
              <div className="visual-top">
                <span className="visual-dot" />
                <span>CAREER OPPORTUNITY</span>
                <Sparkles size={17} />
              </div>
              <div className="visual-icon"><BriefcaseBusiness size={29} /></div>
              <h3>Your talent has a place.</h3>
              <p>Find roles that match your skills and ambitions.</p>
              <div className="visual-tags">
                <span>Technology</span><span>Design</span><span>Business</span>
              </div>
              <div className="visual-progress">
                <span />
              </div>
              <small>Make your next move count.</small>
            </div>
            <div className="floating-note note-one">
              <span className="note-icon"><TrendingUp size={18} /></span>
              <div><strong>Grow your career</strong><small>One opportunity at a time</small></div>
            </div>
            <div className="floating-note note-two">
              <span className="note-icon"><Building2 size={18} /></span>
              <div><strong>Explore companies</strong><small>Discover your next team</small></div>
            </div>
          </div>
        </div>
      </section>

      <section className="stats-section">
        <div className="container stats-grid">
          <div><strong>Discover</strong><span>Relevant opportunities</span></div>
          <div><strong>Showcase</strong><span>Your professional profile</span></div>
          <div><strong>Connect</strong><span>With hiring teams</span></div>
          <div><strong>Grow</strong><span>Into your next role</span></div>
        </div>
      </section>

      <section className="section container">
        <div className="section-heading">
          <div>
            <span className="section-kicker">OPPORTUNITIES AWAIT</span>
            <h2>Featured opportunities</h2>
            <p>Explore the latest roles published by recruiters.</p>
          </div>
          <Link to="/jobs" className="text-link">
            View all jobs <ArrowRight size={17} />
          </Link>
        </div>

        {loading ? (
          <div className="empty-state">Loading opportunities...</div>
        ) : jobs.length ? (
          <div className="jobs-grid">
            {jobs.map((job) => <JobCard key={job.id} job={job} />)}
          </div>
        ) : (
          <div className="empty-state">
            <BriefcaseBusiness size={30} />
            <h3>New opportunities are on the way</h3>
            <p>Recruiters can publish jobs after creating an account.</p>
            <Link to="/register" className="btn btn-primary">Join CareerHub</Link>
          </div>
        )}
      </section>

      <section className="cta-section">
        <div className="container cta-inner">
          <div>
            <span className="section-kicker">TAKE THE NEXT STEP</span>
            <h2>Your next opportunity could start today.</h2>
            <p>Create your profile, add your professional links and get ready to apply.</p>
          </div>
          <Link to="/register" className="btn btn-light">
            Create your profile <ArrowRight size={18} />
          </Link>
        </div>
      </section>
    </main>
  );
}
