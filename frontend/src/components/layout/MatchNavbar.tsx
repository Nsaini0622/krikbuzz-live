import { useState } from "react";
import { Activity, Menu, X } from "lucide-react";
import { Link } from "react-router-dom";

import ThemeToggle from "../ui/ThemeToggle";
import { useAuthStore } from "../../stores/auth.store";

export default function MatchNavbar() {
  const [menuOpen, setMenuOpen] = useState(false);

  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);

  const navigation = (
    <>
      <a
        href="#match-centre"
        onClick={() => setMenuOpen(false)}
      >
        Live Match
      </a>

      <a
        href="#match-details"
        onClick={() => setMenuOpen(false)}
      >
        Match Details
      </a>

      {user?.role === "admin" && (
        <Link
          to="/admin"
          onClick={() => setMenuOpen(false)}
        >
          Admin
        </Link>
      )}

      {!user ? (
        <>
          <Link
            to="/login"
            onClick={() => setMenuOpen(false)}
          >
            Login
          </Link>

          <Link
            to="/signup"
            onClick={() => setMenuOpen(false)}
          >
            Sign up
          </Link>
        </>
      ) : (
        <>
          <span className="kb-small kb-muted">
            {user.name}
          </span>

          <button
            className="kb-button"
            onClick={() => {
              logout();
              setMenuOpen(false);
            }}
          >
            Logout
          </button>
        </>
      )}
    </>
  );

  return (
    <header className="kb-navbar">
      <div className="kb-container kb-nav-inner">
        <Link to="/" className="kb-logo">
          <Activity size={26} aria-hidden="true" />
          krikbuzz.
        </Link>

        <nav
          className="kb-nav-links"
          aria-label="Main navigation"
        >
          {navigation}
        </nav>

        <div className="kb-row">
          <ThemeToggle />

          <button
            className="kb-icon-button kb-mobile-toggle"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label={
              menuOpen ? "Close menu" : "Open menu"
            }
            aria-expanded={menuOpen}
            aria-controls="mobile-navigation"
          >
            {menuOpen ? <X /> : <Menu />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <nav
          id="mobile-navigation"
          className="kb-mobile-menu"
          aria-label="Mobile navigation"
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              setMenuOpen(false);
            }
          }}
        >
          {navigation}
        </nav>
      )}
    </header>
  );
}