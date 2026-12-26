import { Link, useLocation } from "@tanstack/react-router";
import { LogOut } from "lucide-react";
import CrownMark from "@/components/CrownMark";
import { useAuth } from "@/lib/AuthContext";
import { usePrisonSettings } from "@/lib/prisonSettings";
import { isManager, isSupervisor, staffRole } from "@/lib/roles";
import { nameFromEmail } from "@/lib/custody";

const NAV = [
  { label: "Dashboard", to: "/" },
  { label: "Record arrival", to: "/intake" },
  { label: "Parcel queue", to: "/parcels" },
  { label: "Reports", to: "/reports", supervisorOnly: true },
  { label: "Staff access", to: "/staff", supervisorOnly: true },
  { label: "Prison settings", to: "/settings", managerOnly: true },
];

export default function AppShell({ children }) {
  const { user, logout, isLoadingAuth } = useAuth();
  const { settings } = usePrisonSettings();
  const location = useLocation();
  const path = location.pathname;
  const supervisor = isSupervisor(user);
  const manager = isManager(user);

  const links = NAV.filter(
    (item) => (!item.supervisorOnly || supervisor) && (!item.managerOnly || manager)
  );

  const displayName = nameFromEmail(user?.email) || user?.full_name || user?.email;

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <header className="bg-gov-black text-white border-b-4 border-gov-blue">
        <div className="app-container flex flex-wrap items-center justify-between gap-3 py-3">
          <Link to="/" className="flex min-w-0 items-center gap-3">
            <CrownMark className="h-9 w-9 shrink-0 text-white" />
            <span className="min-w-0 leading-tight">
              <span className="block text-[17px] font-bold tracking-tight">Parcel Custody</span>
              <span className="block truncate text-[11px] uppercase tracking-[0.12em] text-white/60">
                HM Prison &amp; Probation Service · {settings.prison_name}
              </span>
            </span>
          </Link>

          {!isLoadingAuth && user && (
            <div className="flex items-center gap-3">
              <div className="hidden text-right sm:block">
                <div className="text-sm font-semibold">{displayName}</div>
                <div className="text-[11px] uppercase tracking-wide text-white/60">
                  {staffRole(user)}
                </div>
              </div>
              <button
                type="button"
                onClick={() => logout()}
                className="inline-flex h-10 items-center gap-1.5 border border-white/40 px-3 text-sm font-semibold text-white hover:bg-white/10"
              >
                <LogOut className="h-4 w-4" />
                Sign out
              </button>
            </div>
          )}
        </div>
      </header>

      <nav className="border-b border-gov-grey bg-white" aria-label="Main">
        <div className="app-container flex flex-wrap gap-x-1 gap-y-0">
          {links.map((item) => {
            const active = item.to === "/" ? path === "/" : path.startsWith(item.to);
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`whitespace-nowrap border-b-4 px-3 py-3 text-[15px] font-semibold transition-colors ${
                  active
                    ? "border-gov-blue text-gov-black"
                    : "border-transparent text-gov-mid-grey hover:border-gov-grey hover:text-gov-black"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </div>
      </nav>

      <main className="flex-1">{children}</main>

      <footer className="mt-12 border-t border-gov-grey bg-gov-light-grey">
        <div className="app-container flex flex-wrap items-center justify-between gap-2 py-5 text-[13px] text-gov-mid-grey">
          <span>Parcel Custody · Internal use only</span>
          <span>All custody actions are recorded in the audit trail.</span>
        </div>
      </footer>
    </div>
  );
}