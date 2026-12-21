
import { MapPin, Clock3, BriefcaseBusiness, ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";

export default function JobCard({ job }) {
  const initials = (job.company || "CH")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();

  return (
    <article className="job-card">
      <div className="job-card-top">
        <div className="company-avatar">{initials}</div>
        <span className="job-type">{job.jobType || "Full Time"}</span>
      </div>

      <h3>{job.title}</h3>
      <p className="company-name">{job.company}</p>

      <div className="job-meta">
        <span><MapPin size={15} /> {job.location}</span>
        <span><BriefcaseBusiness size={15} /> {job.jobType || "Full Time"}</span>
      </div>

      <div className="job-card-bottom">
        <strong>{job.salary || "Salary not specified"}</strong>
        <Link to={`/jobs/${job.id}`} className="job-arrow" aria-label="View job">
          <ArrowUpRight size={19} />
        </Link>
      </div>
    </article>
  );
}
