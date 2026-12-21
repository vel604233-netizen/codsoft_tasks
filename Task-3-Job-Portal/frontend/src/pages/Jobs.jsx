
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { BriefcaseBusiness, Search } from "lucide-react";
import { api } from "../services/api";
import JobCard from "../components/JobCard";
import SearchBar from "../components/SearchBar";

export default function Jobs() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const keyword = searchParams.get("keyword") || "";

  const loadJobs = async (term = keyword) => {
    setLoading(true);
    setError("");
    try {
      const data = term ? await api.searchJobs(term) : await api.getJobs();
      setJobs(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || "Unable to load jobs.");
      setJobs([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadJobs(keyword);
  }, [keyword]);

  const handleSearch = (term) => {
    if (term) setSearchParams({ keyword: term });
    else setSearchParams({});
  };

  return (
    <main className="page-background">
      <section className="jobs-hero">
        <div className="container">
          <span className="section-kicker">FIND YOUR FIT</span>
          <h1>Explore opportunities.</h1>
          <p>Search roles and discover where your skills can make an impact.</p>
          <SearchBar onSearch={handleSearch} />
        </div>
      </section>

      <section className="container jobs-page-content">
        <div className="jobs-list-heading">
          <div>
            <h2>{keyword ? `Results for "${keyword}"` : "Latest opportunities"}</h2>
            <p>{loading ? "Finding opportunities..." : `${jobs.length} job(s) available`}</p>
          </div>
        </div>

        {loading ? (
          <div className="empty-state">Loading jobs...</div>
        ) : error ? (
          <div className="empty-state error-state">{error}</div>
        ) : jobs.length ? (
          <div className="jobs-grid">
            {jobs.map((job) => <JobCard key={job.id} job={job} />)}
          </div>
        ) : (
          <div className="empty-state">
            <Search size={30} />
            <h3>No matching jobs found</h3>
            <p>Try another keyword or check back later.</p>
            <button className="btn btn-outline" onClick={() => handleSearch("")}>
              View all jobs
            </button>
          </div>
        )}
      </section>
    </main>
  );
}
