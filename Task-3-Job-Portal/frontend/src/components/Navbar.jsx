
import { Link, NavLink, useNavigate } from "react-router-dom";
import {
  BriefcaseBusiness,
  Menu,
  UserRound,
  LogOut,
  LayoutDashboard,
  PlusCircle,
  Users,
  Search
} from "lucide-react";

import { useAuth } from "../context/AuthContext";
import { useState } from "react";

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    setMenuOpen(false);
    navigate("/");
  };

  const closeMenu = () => setMenuOpen(false);

  return (
    <header className="navbar">
      <div className="nav-inner">

        <Link to="/" className="brand" onClick={closeMenu}>
          <span className="brand-icon">
            <BriefcaseBusiness size={21} />
          </span>
          <span>
            Career<span className="brand-highlight">Hub</span>
          </span>
        </Link>

        <button
          className="mobile-menu"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label="Toggle navigation"
        >
          <Menu size={22} />
        </button>

        <nav className={menuOpen ? "nav-links open" : "nav-links"}>

          {!user && (
            <>
              <NavLink to="/" onClick={closeMenu}>Home</NavLink>
              <NavLink to="/jobs" onClick={closeMenu}>
                Find Jobs
              </NavLink>
            </>
          )}

          {user?.role === "CANDIDATE" && (
            <>
              <NavLink to="/" onClick={closeMenu}>Home</NavLink>
              <NavLink to="/jobs" onClick={closeMenu}>
                <Search size={15} /> Find Jobs
              </NavLink>
              <NavLink to="/candidate" onClick={closeMenu}>
                <LayoutDashboard size={15} /> My Dashboard
              </NavLink>
            </>
          )}

          {user?.role === "RECRUITER" && (
            <>
              <NavLink to="/recruiter" onClick={closeMenu}>
                <LayoutDashboard size={15} /> Dashboard
              </NavLink>
              <NavLink to="/recruiter" onClick={closeMenu}>
                <PlusCircle size={15} /> Post a Job
              </NavLink>
              <NavLink to="/recruiter" onClick={closeMenu}>
                <Users size={15} /> Applications
              </NavLink>
            </>
          )}

        </nav>

        <div className="nav-actions">
          {user ? (
            <>
              <span className="nav-user">
                <UserRound size={16} />
                {user.name}
              </span>

              <button
                className="btn btn-outline btn-small"
                onClick={handleLogout}
              >
                <LogOut size={15} /> Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="nav-login">
                Log in
              </Link>

              <Link
                to="/register"
                className="btn btn-primary btn-small"
              >
                Get Started
              </Link>
            </>
          )}
        </div>

      </div>
    </header>
  );
}
