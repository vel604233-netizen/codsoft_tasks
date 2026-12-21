
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { MapPin, BriefcaseBusiness, ArrowLeft, CheckCircle2 } from "lucide-react";
import { api } from "../services/api";
import { useAuth } from "../context/AuthContext";

export default function JobDetails() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);
  const [applying, setApplying] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    api.getJob(id)
      .then(setJob)
      .catch(() => setJob(null))
      .finally(() => setLoading(false));
  }, [id]);

  const apply = async () => {
    if (!user) {
      navigate("/login");
      return;
    }

    if (user.role !== "CANDIDATE") {
      setMessage("Only candidate accounts can apply for jobs.");
      return;
    }

    setApplying(true);
    setMessage("");

    try {
      await api.applyForJob({
        candidateId: user.id,
        jobId: Number(id),
        resumeFileName: user.resumeFileName || "",
      });
      setMessage("Your application has been submitted successfully.");
    } catch (error) {
      setMessage(error.message || "Unable to submit your application.");
    } finally {
      setApplying(false);
    }
  };

  if (loading) return <div className="container page-message">Loading job details...</div>;

  if (!job) {
    return (
      <div className="container page-message">
        <h2>Job not found</h2>
        <Link to="/jobs" className="text-link">Back to jobs</Link>
      </div>
    );
  }

  const initials = (job.company || "CH").slice(0, 2).toUpperCase();

  return (
    <main className="page-background details-page">
      <div className="container">
        <Link to="/jobs" className="back-link"><ArrowLeft size={17} /> Back to jobs</Link>

        <div className="details-layout">
          <article className="details-main panel">
            <div className="details-company">
              <div className="company-avatar large-avatar">{initials}</div>
              <div>
                <h1>{job.title}</h1>
                <p>{job.company}</p>
              </div>
            </div>

            <div className="job-meta details-meta">
              <span><MapPin size={16} /> {job.location}</span>
              <span><BriefcaseBusiness size={16} /> {job.jobType}</span>
              <strong>{job.salary || "Salary not specified"}</strong>
            </div>

            <hr className="soft-divider" />

            <h2>About this opportunity</h2>
            <p className="job-description">{job.description || "No description provided."}</p>
          </article>

          <aside className="details-sidebar panel">
            <span className="section-kicker">APPLICATION</span>
            <h2>Ready to take the next step?</h2>
            <p>Review the opportunity and submit your application.</p>
            <button
              className="btn btn-primary full-width"
              onClick={apply}
              disabled={applying}
            >
              {applying ? "Submitting..." : "Apply for this job"}
            </button>
            {message && (
              <div className={message.includes("successfully") ? "notice success" : "notice"}>
                {message.includes("successfully") && <CheckCircle2 size={17} />}
                {message}
              </div>
            )}
            {!user && <p className="hint">You'll need a candidate account to apply.</p>}
            {user?.role === "CANDIDATE" && (
              <p className="hint">
                Resume on profile: {user.resumeFileName || "Not uploaded yet"}
              </p>
            )}
          </aside>
        </div>
      </div>
    </main>
  );
}
