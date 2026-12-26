import { useCallback, useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { nameFromEmail } from "@/lib/custody";
import { staffRole } from "@/lib/roles";
import { setStaffRole } from "@/lib/server-fns";

export default function StaffRoleList() {
  const { user } = useAuth();
  const changeAccess = useServerFn(setStaffRole);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const list = await base44.entities.User.list();
      setUsers(list || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const change = async (id, value) => {
    setError("");
    const result = await changeAccess({ data: { userId: id, staffRole: value } });
    if (!result?.ok) setError(result?.error || "The access level could not be changed.");
    await load();
  };

  return (
    <section className="mt-10">
      <h2 className="text-[22px] font-bold text-gov-black">Staff access levels</h2>
      <p className="mt-1 max-w-2xl text-[16px] text-gov-mid-grey">
        Staff work parcels. Supervisors can also correct records, override a status and see reports.
        Managers can additionally change everything on this page.
      </p>

      {error && (
        <p className="mt-4 border-l-4 border-gov-red bg-[#fdf3f1] p-3 text-[15px] font-semibold text-gov-black">
          {error}
        </p>
      )}

      <div className="mt-4 overflow-x-auto border border-gov-grey">
        <table className="data-table">
          <thead>
            <tr>
              <th scope="col">Staff member</th>
              <th scope="col" className="hidden sm:table-cell">
                Email
              </th>
              <th scope="col">Access level</th>
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr>
                <td colSpan={3} className="py-6 text-gov-mid-grey">
                  Loading staff…
                </td>
              </tr>
            )}
            {!loading && users.length === 0 && (
              <tr>
                <td colSpan={3} className="py-6 text-gov-mid-grey">
                  No staff accounts yet.
                </td>
              </tr>
            )}
            {!loading &&
              users.map((member) => (
                <tr key={member.id}>
                  <td className="font-semibold">
                    {nameFromEmail(member.email) || member.full_name || "Not set"}
                    <span className="block font-normal text-[13px] text-gov-mid-grey sm:hidden">
                      {member.email}
                    </span>
                  </td>
                  <td className="hidden text-gov-mid-grey sm:table-cell">{member.email}</td>
                  <td>
                    <select
                      value={staffRole(member)}
                      onChange={(event) => change(member.id, event.target.value)}
                      disabled={member.id === user?.id}
                      className="h-11 w-full max-w-[190px] rounded-none border-2 border-gov-black bg-white px-2 text-[15px] disabled:border-gov-grey disabled:bg-gov-light-grey disabled:text-gov-mid-grey"
                      aria-label={`Access level for ${member.email}`}
                    >
                      <option value="Staff">Staff</option>
                      <option value="Supervisor">Supervisor</option>
                      <option value="Manager">Manager</option>
                    </select>
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}