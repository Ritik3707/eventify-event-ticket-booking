
import { Link, useNavigate } from "react-router-dom";
import { CalendarDays, Ticket, LayoutDashboard, LogOut } from "lucide-react";
import { useAuth } from "../context/AuthContext";

const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <nav className="border-b border-slate-800 bg-slate-950 px-5 py-4 text-white md:px-12">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4">

        <Link to="/events" className="text-2xl font-bold tracking-tight">
          Event<span className="text-indigo-400">ify</span>
        </Link>

        <div className="flex flex-wrap items-center gap-5 text-sm">

          <Link
            to="/events"
            className="flex items-center gap-2 text-slate-300 transition hover:text-indigo-400"
          >
            <CalendarDays size={17} />
            Events
          </Link>

          <Link
            to="/bookings"
            className="flex items-center gap-2 text-slate-300 transition hover:text-indigo-400"
          >
            <Ticket size={17} />
            My Bookings
          </Link>

          {user?.role === "ADMIN" && (
            <Link
              to="/admin"
              className="flex items-center gap-2 text-slate-300 transition hover:text-indigo-400"
            >
              <LayoutDashboard size={17} />
              Admin
            </Link>
          )}

          <div className="hidden border-l border-slate-700 pl-5 text-slate-400 sm:block">
            {user?.email}
          </div>

          <button
            onClick={handleLogout}
            className="flex items-center gap-2 rounded-lg bg-red-500/10 px-4 py-2 font-semibold text-red-400 transition hover:bg-red-500/20"
          >
            <LogOut size={17} />
            Logout
          </button>

        </div>
      </div>
    </nav>
  );
};

export default Navbar;
