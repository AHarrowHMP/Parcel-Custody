import { useCallback, useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { nameFromEmail } from "@/lib/custody";
import { staffRole } from "@/lib/roles";

export default function StaffRoleList() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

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

  return (
    <section className="mt-10">
      <h2 className="text-[22px] font-bold text-gov-black">Staff access levels</h2>
      <p className="mt-1 max-w-2xl text-[16px] text-gov-mid-grey">
        Staff work parcels. Supervisors can also correct records, override a status and see reports.
        Managers can additionally change everything on this page in the server-hosted Base44 app.
      </p>
      <p className="mt-3 border-l-4 border-gov-blue bg-gov-light-grey p-3 text-[15px] text-gov-black">
        Access levels are read-only on GitHub Pages. Change staff roles in the server-hosted Base44 app.
      </p>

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
                  <td>{staffRole(member)}</td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}