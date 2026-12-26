import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, ScanLine, ShieldAlert } from "lucide-react";
import { base44 } from "@/api/base44Client";
import StatusBadge from "@/components/StatusBadge";
import { useAuth } from "@/lib/AuthContext";
import { usePrisonSettings } from "@/lib/prisonSettings";
import { isSupervisor } from "@/lib/roles";
import { PARCEL_STATUS, STATUS_META, STATUS_ORDER, formatDateTime } from "@/lib/parcelStatus";

export const Route = createFileRoute("/_authed/")({
  head: () => ({ meta: [{ title: "Parcel operations · Parcel Custody" }] }),
  component: DashboardPage,
});

const QUEUE_STATUSES = STATUS_ORDER.filter((status) => status !== PARCEL_STATUS.REFUSED);

function DashboardPage() {
  const { user } = useAuth();
  const { settings } = usePrisonSettings();
  const supervisor = isSupervisor(user);
  const [counts, setCounts] = useState(null);
  const [recent, setRecent] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const [agg, page] = await Promise.all([
          base44.entities.Parcel.aggregate({ query: {}, groupBy: "status" }),
          base44.entities.Parcel.list({ sort: "-created_date", limit: 8 }),
        ]);
        if (!active) return;
        const map = {};
        (agg.rows || []).forEach((row) => {
          map[row.status] = row.count;
        });
        setCounts(map);
        setRecent(page.items || []);
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, []);

  const heldCount = counts?.[PARCEL_STATUS.HELD] || 0;

  return (
    <div className="app-container py-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[13px] font-bold uppercase tracking-[0.14em] text-gov-mid-grey">
            {settings.prison_name} · Reception
          </p>
          <h1 className="mt-1 text-[32px] font-bold leading-tight tracking-tight text-gov-black sm:text-[40px]">
            Parcel operations
          </h1>
          <p className="mt-2 max-w-2xl text-[17px] text-gov-mid-grey">
            Record arrivals, run searches and release parcels to recipients. Every action is stamped
            with your name, date and time.
          </p>
        </div>
        <Link
          to="/intake"
          className="btn-gov inline-flex items-center gap-2 px-5 py-3 text-[16px] font-bold"
        >
          <ScanLine className="h-5 w-5" />
          Record a parcel arrival
        </Link>
      </div>

      <section className="mt-8" aria-labelledby="queues-heading">
        <h2 id="queues-heading" className="text-[19px] font-bold text-gov-black">
          Custody queues
        </h2>
        {loading ? (
          <p className="mt-3 border border-gov-grey p-4 text-[15px] text-gov-mid-grey">
            Loading the parcel register…
          </p>
        ) : (
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {QUEUE_STATUSES.map((status) => (
              <Link
                key={status}
                to="/parcels"
                search={{ status }}
                className="panel group flex items-start justify-between gap-4 p-4 transition-colors hover:border-gov-blue"
              >
                <div>
                  <StatusBadge status={status} />
                  <p className="mt-2 text-[13px] leading-snug text-gov-mid-grey">
                    {STATUS_META[status].description}
                  </p>
                </div>
                <div className="text-right">
                  <span className="block text-[32px] font-bold leading-none text-gov-black">
                    {counts?.[status] || 0}
                  </span>
                  <ArrowRight className="ml-auto mt-2 h-4 w-4 text-gov-blue opacity-0 transition-opacity group-hover:opacity-100" />
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {supervisor && heldCount > 0 && (
        <div className="mt-6 flex items-start gap-3 border-l-4 border-gov-red bg-[#fdf3f1] p-4">
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-gov-red" />
          <div>
            <p className="text-[15px] font-bold text-gov-black">
              {heldCount} parcel{heldCount === 1 ? "" : "s"} held for supervisor review
            </p>
            <Link to="/parcels" search={{ status: PARCEL_STATUS.HELD }} className="gov-link text-[15px]">
              Review held parcels
            </Link>
          </div>
        </div>
      )}

      {settings.local_rules && (
        <section className="mt-8 border-l-4 border-gov-blue bg-gov-light-grey p-4">
          <h2 className="text-[15px] font-bold text-gov-black">Establishment parcel rules</h2>
          <p className="mt-1 whitespace-pre-line text-[15px] text-gov-black">{settings.local_rules}</p>
        </section>
      )}

      <section className="mt-10" aria-labelledby="recent-heading">
        <div className="flex items-end justify-between gap-4">
          <h2 id="recent-heading" className="text-[19px] font-bold text-gov-black">
            Latest custody activity
          </h2>
          <Link to="/parcels" className="gov-link text-[15px] font-semibold">
            View full queue
          </Link>
        </div>
        <div className="mt-3 overflow-x-auto border border-gov-grey">
          <table className="data-table">
            <thead>
              <tr>
                <th scope="col">Reference</th>
                <th scope="col">Recipient</th>
                <th scope="col" className="hidden sm:table-cell">
                  Sender
                </th>
                <th scope="col">Status</th>
                <th scope="col" className="hidden sm:table-cell">
                  Accepted
                </th>
              </tr>
            </thead>
            <tbody>
              {recent.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-6 text-gov-mid-grey">
                    No parcels have been recorded yet.{" "}
                    <Link to="/intake" className="gov-link">
                      Record the first arrival
                    </Link>
                    .
                  </td>
                </tr>
              )}
              {recent.map((parcel) => (
                <tr key={parcel.id}>
                  <td>
                    <Link
                      to="/parcels/$parcelId"
                      params={{ parcelId: parcel.id }}
                      className="gov-link font-mono text-[14px] font-semibold"
                    >
                      {parcel.reference}
                    </Link>
                  </td>
                  <td>{parcel.recipient_name}</td>
                  <td className="hidden sm:table-cell">{parcel.sender}</td>
                  <td>
                    <StatusBadge status={parcel.status} />
                  </td>
                  <td className="hidden text-gov-mid-grey sm:table-cell">
                    {formatDateTime(parcel.arrival_date)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}