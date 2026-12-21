
import { Search, MapPin } from "lucide-react";
import { useState } from "react";

export default function SearchBar({ onSearch, compact = false }) {
  const [keyword, setKeyword] = useState("");

  const submit = (event) => {
    event.preventDefault();
    onSearch(keyword.trim());
  };

  return (
    <form className={`search-bar ${compact ? "search-compact" : ""}`} onSubmit={submit}>
      <div className="search-field">
        <Search size={20} />
        <input
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          placeholder="Job title, skills or company"
        />
      </div>
      <div className="search-field location-field">
        <MapPin size={19} />
        <span>Search across locations</span>
      </div>
      <button className="btn btn-primary" type="submit">
        Search jobs
      </button>
    </form>
  );
}
