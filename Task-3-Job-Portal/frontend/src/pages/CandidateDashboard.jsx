
import { useEffect, useState } from "react";
import {
  UserRound, FileText, BriefcaseBusiness, Clock3,
  CheckCircle2, ExternalLink
} from "lucide-react";
import { api } from "../services/api";
import { useAuth } from "../context/AuthContext";
import ProfileForm from "../components/ProfileForm";
import ResumeUpload from "../components/ResumeUpload";
import CommunicationPanel from "../components/CommunicationPanel";

export default function CandidateDashboard() {
  const { user } = useAuth();
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.getCandidateApplications(user.id)
      .then((data) => setApplications(Array.isArray(data) ? data : []))
      .catch(() => setApplications([]))
      .finally(() => setLoading(false));
  }, [user.id]);

  const profileFields = [
    user?.linkedinUrl,
    user?.githubUrl,
    user?.portfolioUrl,
    user?.skills,
    user?.achievements,
    user?.leadershipExperience,
    user?.teamworkExperience,
    user?.individualContributions,
  ];

  const completion = Math.round(
    (profileFields.filter((value) => value?.trim()).length + (user?.resumeFileName ? 1 : 0)) / 9 * 100
  );

  const statusClass = (status) => {
    const value = (status || "APPLIED").toLowerCase();
    return `status-pill status-${value}`;
  };

  return (
    <main className="dashboard-page">
      <div className="container">
        <div className="dashboard-welcome">
          <div>
            <span className="section-kicker">CANDIDATE WORKSPACE</span>
            <h1>Welcome back, {user.name}</h1>
            <p>Manage your professional identity and keep track of your applications.</p>
          </div>
          <div className="candidate-avatar"><UserRound size={27} /></div>
        </div>

        <div className="dashboard-stats">
          <div className="dashboard-stat">
            <span className="stat-icon purple"><BriefcaseBusiness size={20} /></span>
            <div><strong>{applications.length}</strong><small>Applications</small></div>
          </div>
          <div className="dashboard-stat">
            <span className="stat-icon blue"><Clock3 size={20} /></span>
            <div><strong>{applications.filter(a => a.status === "APPLIED").length}</strong><small>Under review</small></div>
          </div>
          <div className="dashboard-stat">
            <span className="stat-icon green"><CheckCircle2 size={20} /></span>
            <div><strong>{applications.filter(a => a.status === "SHORTLISTED" || a.status === "HIRED").length}</strong><small>Positive updates</small></div>
          </div>
          <div className="dashboard-stat">
            <span className="stat-icon orange"><FileText size={20} /></span>
            <div><strong>{completion}%</strong><small>Profile completion</small></div>
          </div>
        </div>
        <CommunicationPanel />
        <div className="dashboard-columns">
          <div className="dashboard-main-column">
            <ResumeUpload />

            <section className="panel applications-panel">
              <div className="dashboard-section-heading">
                <div>
                  <span className="section-kicker">YOUR JOB SEARCH</span>
                  <h2>My applications</h2>
                  <p>Track the progress of your submitted applications.</p>
                </div>
              </div>

              {loading ? (
                <p className="muted-text">Loading applications...</p>
              ) : applications.length ? (
                <div className="application-list">
                  {applications.map((application) => (
                    <div className="application-row" key={application.id}>
                      <div className="application-company-icon">
                        {(application.company || "CH").slice(0, 2).toUpperCase()}
                      </div>
                      <div className="application-info">
                        <strong>{application.jobTitle || application.title || "Job application"}</strong>
                        <span>{application.company || "Company"}</span>
                      </div>
                      <span className={statusClass(application.status)}>
                        {application.status || "APPLIED"}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="empty-state compact-empty">
                  <BriefcaseBusiness size={27} />
                  <h3>No applications yet</h3>
                  <p>Explore opportunities and apply for roles that match your skills.</p>
                  <a href="/jobs" className="btn btn-primary">Explore jobs</a>
                </div>
              )}
            </section>
          </div>

          <aside className="dashboard-side-column">
            <section className="panel completion-panel">
              <span className="section-kicker">PROFILE STRENGTH</span>
              <h2>{completion}% complete</h2>
              <div className="completion-track"><span style={{ width: `${completion}%` }} /></div>
              <p>Add your links, skills, achievements and resume to build a stronger profile.</p>
            </section>

            <section className="panel quick-links-panel">
              <h3>Professional links</h3>
              {[
                ["LinkedIn", user.linkedinUrl],
                ["GitHub", user.githubUrl],
                ["Portfolio", user.portfolioUrl],
                ["Website", user.websiteUrl],
              ].filter(([, url]) => url).map(([label, url]) => (
                <a key={label} href={url} target="_blank" rel="noreferrer">
                  {label} <ExternalLink size={14} />
                </a>
              ))}
              {!profileFields.some(Boolean) && <p className="muted-text">Add your links in your profile.</p>}
            </section>
          </aside>
        </div>
        <CommunicationPanel />
        <ProfileForm />
      </div>
    </main>
  );
}
