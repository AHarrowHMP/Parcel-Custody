import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import EstablishmentForm from "@/components/settings/EstablishmentForm";
import StaffRoleList from "@/components/settings/StaffRoleList";
import { useAuth } from "@/lib/AuthContext";
import { fetchSettingsRecord } from "@/lib/prisonSettings";
import { isManager } from "@/lib/roles";

export const Route = createFileRoute("/_authed/settings")({
  head: () => ({ meta: [{ title: "Prison settings · Parcel Custody" }] }),
  component: SettingsPage,
});

function SettingsPage() {
  const { user, isLoadingAuth } = useAuth();
  const manager = isManager(user);
  const [record, setRecord] = useState(undefined);

  useEffect(() => {
    if (isLoadingAuth || !manager) return;
    let active = true;
    fetchSettingsRecord()
      .then((value) => {
        if (active) setRecord(value);
      })
      .catch(() => {
        if (active) setRecord(null);
      });
    return () => {
      active = false;
    };
  }, [isLoadingAuth, manager]);

  if (!isLoadingAuth && !manager) {
    return (
      <div className="app-container py-8">
        <h1 className="text-[28px] font-bold text-gov-black">Prison settings</h1>
        <p className="mt-3 border-l-4 border-gov-red bg-[#fdf3f1] p-4 text-[16px] text-gov-black">
          Only a manager can open the prison dashboard and change the establishment settings.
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
        Prison settings
      </h1>
      <p className="mt-2 max-w-2xl text-[17px] text-gov-mid-grey">
        The prison dashboard: change the establishment name and code, the rules staff work to, the
        search checklist. Staff access levels are managed in the server-hosted Base44 app.
      </p>

      {record === undefined ? (
        <p className="mt-6 border border-gov-grey p-4 text-[15px] text-gov-mid-grey">
          Loading the establishment settings…
        </p>
      ) : (
        <EstablishmentForm record={record} onSaved={setRecord} />
      )}

      {!isLoadingAuth && manager && <StaffRoleList />}
    </div>
  );
}