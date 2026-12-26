import { useCallback, useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { UserPlus } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAuth } from "@/lib/AuthContext";
import { nameFromEmail } from "@/lib/custody";
import { isManager, isSupervisor, staffRole } from "@/lib/roles";
import { setStaffRole } from "@/lib/server-fns";
import { formatDate } from "@/lib/parcelStatus";

export const Route = createFileRoute("/_authed/staff")({
  head: () => ({ meta: [{ title: "Staff access · Parcel Custody" }] }),
  component: StaffPage,
});

function StaffPage() {
  const { user, isLoadingAuth } = useAuth();
  const supervisor = isSupervisor(user);
  const manager = isManager(user);
  const changeAccess = useServerFn(setStaffRole);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("user");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      const list = await base44.entities.User.list();
      setUsers(list || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isLoadingAuth) return;
    if (!supervisor) {
      setLoading(false);
      return;
    }
    load();
  }, [isLoadingAuth, supervisor, load]);

  const invite = async (event) => {
    event.preventDefault();
    setMessage("");
    setError("");
    if (!email.trim()) {
      setError("Enter the email address of the staff member.");
      return;
    }
    setSaving(true);
    try {
      await base44.users.inviteUser(email.trim(), role);
      setMessage(`Invitation sent to ${email.trim()} as ${role === "admin" ? "supervisor" : "staff"}.`);
      setEmail("");
      setRole("user");
      await load();
    } catch {
      setError("The invitation could not be sent. Check the address and try again.");
    } finally {
      setSaving(false);
    }
  };

  const changeRole = async (id, nextRole) => {
    setError("");
    setMessage("");
    const result = await changeAccess({ data: { userId: id, staffRole: nextRole } });
    if (!result?.ok) setError(result?.error || "The access level could not be changed.");
    await load();
  };

  if (!isLoadingAuth && !supervisor) {
    return (
      <div className="app-container py-8">
        <h1 className="text-[28px] font-bold text-gov-black">Staff access</h1>
        <p className="mt-3 border-l-4 border-gov-red bg-[#fdf3f1] p-4 text-[16px] text-gov-black">
          Only supervisors and managers can manage staff access.
        </p>
        <Link to="/" className="gov-link mt-4 inline-block text-[16px] font-semibold">
          Back to parcel operations
        </Link>
      </div>
    );
  }

  return (
    <div className="app-container py-8">
      <h1 className="text-[32px] font-bold tracking-tight text-gov-black sm:text-[38px]">
        Staff access
      </h1>
      <p className="mt-2 max-w-2xl text-[17px] text-gov-mid-grey">
        Invite staff to Parcel Custody and set whether they work parcels, supervise the establishment
        or manage the prison settings. Names are taken from the email address, so John.Doe@justice.gov.uk
        appears as Doe, John.
      </p>

      <form onSubmit={invite} className="mt-6 border border-gov-grey bg-gov-light-grey p-4">
        <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_200px_auto] md:items-end">
          <div>
            <label htmlFor="staff-email" className="field-label">
              Email address
            </label>
            <Input
              id="staff-email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="John.Doe@justice.gov.uk"
              className="h-11 rounded-none border-2 border-gov-black bg-white text-[16px]"
            />
          </div>
          <div>
            <label htmlFor="staff-role" className="field-label">
              Access level
            </label>
            <Select value={role} onValueChange={setRole}>
              <SelectTrigger
                id="staff-role"
                className="h-11 rounded-none border-2 border-gov-black bg-white text-[16px]"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="user">Staff</SelectItem>
                <SelectItem value="admin">Supervisor</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Button type="submit" disabled={saving} className="btn-gov h-11 gap-2 px-5 text-[15px] font-bold">
            <UserPlus className="h-4 w-4" />
            {saving ? "Sending…" : "Invite staff"}
          </Button>
        </div>
        {message && (
          <p className="mt-3 border-l-4 border-gov-green bg-white p-3 text-[15px] font-semibold text-gov-black">
            {message}
          </p>
        )}
        {error && (
          <p className="mt-3 border-l-4 border-gov-red bg-white p-3 text-[15px] font-semibold text-gov-black">
            {error}
          </p>
        )}
      </form>

      <div className="mt-8 overflow-x-auto border border-gov-grey">
        <table className="data-table">
          <thead>
            <tr>
              <th scope="col">Staff member</th>
              <th scope="col" className="hidden sm:table-cell">
                Email
              </th>
              <th scope="col" className="hidden md:table-cell">
                Joined
              </th>
              <th scope="col">Access level</th>
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr>
                <td colSpan={4} className="py-6 text-gov-mid-grey">
                  Loading staff…
                </td>
              </tr>
            )}
            {!loading && users.length === 0 && (
              <tr>
                <td colSpan={4} className="py-6 text-gov-mid-grey">
                  No staff accounts yet.
                </td>
              </tr>
            )}
            {!loading &&
              users.map((member) => {
                const level = staffRole(member);
                const locked = member.id === user?.id || (level === "Manager" && !manager);
                return (
                  <tr key={member.id}>
                    <td className="font-semibold">
                      {nameFromEmail(member.email) || member.full_name || "Not set"}
                      <span className="block font-normal text-[13px] text-gov-mid-grey sm:hidden">
                        {member.email}
                      </span>
                    </td>
                    <td className="hidden text-gov-mid-grey sm:table-cell">{member.email}</td>
                    <td className="hidden text-gov-mid-grey md:table-cell">
                      {formatDate(member.created_date)}
                    </td>
                    <td>
                      <select
                        value={level}
                        onChange={(event) => changeRole(member.id, event.target.value)}
                        disabled={locked}
                        className="h-11 w-full max-w-[190px] rounded-none border-2 border-gov-black bg-white px-2 text-[15px] disabled:border-gov-grey disabled:bg-gov-light-grey disabled:text-gov-mid-grey"
                        aria-label={`Access level for ${member.email}`}
                      >
                        <option value="Staff">Staff</option>
                        <option value="Supervisor">Supervisor</option>
                        <option value="Manager" disabled={!manager}>
                          Manager
                        </option>
                      </select>
                    </td>
                  </tr>
                );
              })}
          </tbody>
        </table>
      </div>

      <p className="mt-4 text-[14px] text-gov-mid-grey">
        Staff record arrivals, search parcels and hand them over. Supervisors can also correct
        records, override a status, see reports and manage access. Managers additionally change the
        establishment name, rules and access levels.
      </p>
    </div>
  );
}