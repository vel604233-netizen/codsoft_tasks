
import { useEffect, useState } from "react";
import {
  BriefcaseBusiness,
  Users,
  PlusCircle,
  ClipboardList,
  RefreshCw
} from "lucide-react";

import { api } from "../services/api";
import { useAuth } from "../context/AuthContext";
import CommunicationPanel from "../components/CommunicationPanel";

const emptyJob = {
  title: "",
  company: "",
  location: "",
  jobType: "Full Time",
  salary: "",
  description: "",
};

export default function RecruiterDashboard() {
  const { user } = useAuth();

  const [jobs, setJobs] = useState([]);
  const [applications, setApplications] = useState([]);
  const [form, setForm] = useState(emptyJob);

  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  const loadDashboard = async () => {
    setLoading(true);

    try {
      const [jobData, applicationData] = await Promise.all([
        api.getJobsByRecruiter
          ? api.getJobsByRecruiter(user.id)
          : api.getJobs(),

        api.getRecruiterApplications(user.id),
      ]);

      setJobs(Array.isArray(jobData) ? jobData : []);
      setApplications(
        Array.isArray(applicationData) ? applicationData : []
      );
    } catch (error) {
      setMessage(error.message || "Unable to load recruiter data.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user?.id) {
      loadDashboard();
    }
  }, [user?.id]);

  const publishJob = async (event) => {
    event.preventDefault();

    setSaving(true);
    setMessage("");

    try {
      await api.createJob({
        ...form,
        recruiterId: user.id,
      });

      setForm(emptyJob);
      setShowForm(false);
      setMessage("Your job has been published.");

      await loadDashboard();
    } catch (error) {
      setMessage(error.message || "Unable to publish job.");
    } finally {
      setSaving(false);
    }
  };

  const updateStatus = async (applicationId, status) => {
    try {
      await api.updateApplicationStatus(applicationId, status);

      setMessage("Application status updated.");

      await loadDashboard();
    } catch (error) {
      setMessage(error.message || "Unable to update application.");
    }
  };

  return (
    <main className="dashboard-page">
      
      <div className="container">

        {/* Recruiter Welcome */}
        <div className="dashboard-welcome">
          <div>
            <span className="section-kicker">
              RECRUITER WORKSPACE
            </span>

            <h1>Welcome, {user?.name}</h1>

            <p>
              Publish opportunities and discover your next great team member.
            </p>
          </div>

          <button
            className="btn btn-primary"
            onClick={() => setShowForm(!showForm)}
          >
            <PlusCircle size={17} />

            {showForm ? "Close form" : "Post a job"}
          </button>
        </div>

        {/* Dashboard Statistics */}
        <div className="dashboard-stats">

          <div className="dashboard-stat">
            <span className="stat-icon purple">
              <BriefcaseBusiness size={20} />
            </span>

            <div>
              <strong>{jobs.length}</strong>
              <small>Published jobs</small>
            </div>
          </div>

          <div className="dashboard-stat">
            <span className="stat-icon blue">
              <Users size={20} />
            </span>

            <div>
              <strong>{applications.length}</strong>
              <small>Total applicants</small>
            </div>
          </div>

          <div className="dashboard-stat">
            <span className="stat-icon green">
              <ClipboardList size={20} />
            </span>

            <div>
              <strong>
                {
                  applications.filter(
                    (a) => a.status === "SHORTLISTED"
                  ).length
                }
              </strong>

              <small>Shortlisted</small>
            </div>
          </div>

          <div className="dashboard-stat">
            <span className="stat-icon orange">
              <RefreshCw size={20} />
            </span>

            <div>
              <strong>
                {
                  applications.filter(
                    (a) => a.status === "APPLIED"
                  ).length
                }
              </strong>

              <small>Awaiting review</small>
            </div>
          </div>

        </div>
        <CommunicationPanel />

        {/* Notification */}
        {message && (
          <div className="notice success dashboard-notice">
            {message}
          </div>
        )}

        {/* Job Publishing Form */}
        {showForm && (
          <section className="panel recruiter-form-panel">

            <div className="dashboard-section-heading">
              <div>
                <span className="section-kicker">
                  NEW OPPORTUNITY
                </span>

                <h2>Publish a job</h2>

                <p>
                  Share the details candidates need to apply.
                </p>
              </div>
            </div>

            <form
              className="job-publish-form"
              onSubmit={publishJob}
            >

              <div className="form-grid">

                <label>
                  Job title

                  <input
                    required
                    value={form.title}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        title: e.target.value,
                      })
                    }
                    placeholder="e.g. Java Developer"
                  />
                </label>

                <label>
                  Company name

                  <input
                    required
                    value={form.company}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        company: e.target.value,
                      })
                    }
                    placeholder="Company name"
                  />
                </label>

                <label>
                  Location

                  <input
                    required
                    value={form.location}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        location: e.target.value,
                      })
                    }
                    placeholder="e.g. Coimbatore"
                  />
                </label>

                <label>
                  Job type

                  <select
                    value={form.jobType}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        jobType: e.target.value,
                      })
                    }
                  >
                    <option>Full Time</option>
                    <option>Part Time</option>
                    <option>Internship</option>
                    <option>Contract</option>
                    <option>Remote</option>
                  </select>
                </label>

                <label>
                  Salary

                  <input
                    value={form.salary}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        salary: e.target.value,
                      })
                    }
                    placeholder="e.g. ₹4–6 LPA"
                  />
                </label>

              </div>

              <label>
                Job description

                <textarea
                  required
                  rows="5"
                  value={form.description}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      description: e.target.value,
                    })
                  }
                  placeholder="Describe responsibilities, requirements and skills..."
                />
              </label>

              <button
                className="btn btn-primary"
                disabled={saving}
                type="submit"
              >
                <PlusCircle size={17} />

                {saving
                  ? "Publishing..."
                  : "Publish opportunity"}
              </button>

            </form>
          </section>
        )}

        {/* Published Jobs */}
        <section className="panel recruiter-jobs-panel">

          <div className="dashboard-section-heading">
            <div>
              <span className="section-kicker">
                YOUR OPENINGS
              </span>

              <h2>Published jobs</h2>

              <p>
                Opportunities listed by your account.
              </p>
            </div>
          </div>

          {loading ? (
            <p className="muted-text">
              Loading jobs...
            </p>
          ) : jobs.length ? (

            <div className="recruiter-job-list">

              {jobs.map((job) => (
                <div
                  className="recruiter-job-row"
                  key={job.id}
                >

                  <div className="company-avatar">
                    <BriefcaseBusiness size={20} />
                  </div>

                  <div className="application-info">
                    <strong>{job.title}</strong>

                    <span>
                      {job.company} · {job.location}
                    </span>
                  </div>

                  <span className="job-type">
                    {job.jobType}
                  </span>

                </div>
              ))}

            </div>

          ) : (
            <p className="muted-text">
              You haven't published any jobs yet.
            </p>
          )}

        </section>

        {/* Applicant Management */}
        <section className="panel recruiter-applications-panel">

          <div className="dashboard-section-heading">
            <div>
              <span className="section-kicker">
                TALENT PIPELINE
              </span>

              <h2>Manage applicants</h2>

              <p>
                Review applications and update candidate status.
              </p>
            </div>
          </div>

          {loading ? (
            <p className="muted-text">
              Loading applicants...
            </p>
          ) : applications.length ? (

            <div className="table-scroll">

              <table className="applicants-table">

                <thead>
                  <tr>
                    <th>Candidate</th>
                    <th>Position</th>
                    <th>Resume</th>
                    <th>Status</th>
                    <th>Update status</th>
                  </tr>
                </thead>

                <tbody>

                  {applications.map((application) => (
                    <tr key={application.id}>

                      <td>
                        <strong>
                          {application.candidateName || "Candidate"}
                        </strong>

                        <small>
                          {application.candidateEmail || ""}
                        </small>
                      </td>

                      <td>
                        {application.jobTitle ||
                          application.title ||
                          "Job"}
                      </td>

                      <td>
                        {application.resumeFileName ||
                          "Not provided"}
                      </td>

                      <td>
                        <span
                          className={`status-pill status-${(
                            application.status || "applied"
                          ).toLowerCase()}`}
                        >
                          {application.status || "APPLIED"}
                        </span>
                      </td>

                      <td>
                        <select
                          className="status-select"
                          value={application.status || "APPLIED"}
                          onChange={(e) =>
                            updateStatus(
                              application.id,
                              e.target.value
                            )
                          }
                        >
                          <option value="APPLIED">
                            Applied
                          </option>

                          <option value="SHORTLISTED">
                            Shortlisted
                          </option>

                          <option value="REJECTED">
                            Rejected
                          </option>

                          <option value="HIRED">
                            Hired
                          </option>
                        </select>
                      </td>

                    </tr>
                  ))}

                </tbody>

              </table>

            </div>

          ) : (
            <p className="muted-text">
              No applications received yet.
            </p>
          )}

        </section>

        {/* Real-time Chat and Calling */}
        <CommunicationPanel />

      </div>
    </main>
  );
}
