import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Download } from "lucide-react";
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
import StatusBadge from "@/components/StatusBadge";
import { useAuth } from "@/lib/AuthContext";
import { isSupervisor as canSupervise } from "@/lib/roles";
import { STATUS_ORDER, formatDateTime } from "@/lib/parcelStatus";

export const Route = createFileRoute("/_authed/reports")({
  head: () => ({ meta: [{ title: "Reports and audit · Parcel Custody" }] }),
  component: ReportsPage,
});

function toCsv(parcels) {
  const header = [
    "Reference",
    "Recipient",
    "Prison number",
    "Sender",
    "Type",
    "Status",
    "Accepted by",
    "Arrived",
    "Collected",
  ];
  const rows = parcels.map((parcel) => [
    parcel.reference,
    parcel.recipient_name,
    parcel.prisoner_number,
    parcel.sender,
    parcel.parcel_type,
    parcel.status,
    parcel.accepted_by,
    formatDateTime(parcel.arrival_date),
    parcel.collection_date ? formatDateTime(parcel.collection_date) : "",
  ]);
  return [header, ...rows]
    .map((row) => row.map((cell) => `"${String(cell ?? "").replace(/"/g, '""')}"`).join(","))
    .join("\n");
}

function ReportsPage() {
  const { user, isLoadingAuth } = useAuth();
  const isSupervisor = canSupervise(user);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [parcels, setParcels] = useState([]);
  const [audits, setAudits] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (isLoadingAuth) return undefined;
    if (!isSupervisor) {
      setLoading(false);
      return undefined;
    }
    let active = true;
    setLoading(true);
    const load = async () => {
      try {
        const query = {};
        if (statusFilter !== "all") query.status = statusFilter;
        if (from || to) {
          query.arrival_date = {};
          if (from) query.arrival_date.$gte = `${from}T00:00:00.000Z`;
          if (to) query.arrival_date.$lte = `${to}T23:59:59.999Z`;
        }
        const [parcelPage, auditPage] = await Promise.all([
          base44.entities.Parcel.filter(query, { sort: "-arrival_date", limit: 200 }),
          base44.entities.AuditRecord.list({ sort: "-changed_date", limit: 25 }),
        ]);
        if (!active) return;
        setParcels(parcelPage.items || []);
        setAudits(auditPage.items || []);
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [isLoadingAuth, isSupervisor, from, to, statusFilter]);

  const exportCsv = () => {
    const blob = new Blob([toCsv(parcels)], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `parcels-report-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  if (!isLoadingAuth && !isSupervisor) {
    return (
      <div className="app-container py-8">
        <h1 className="text-[28px] font-bold text-gov-black">Reports and audit</h1>
        <p className="mt-3 border-l-4 border-gov-red bg-[#fdf3f1] p-4 text-[16px] text-gov-black">
          Reports and the audit trail are only available to supervisors.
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
        Reports and audit
      </h1>
      <p className="mt-2 max-w-2xl text-[17px] text-gov-mid-grey">
        Filter parcel activity for the establishment and export it, then review every supervisor
        correction.
      </p>

      <div className="mt-6 grid gap-3 border border-gov-grey bg-gov-light-grey p-4 md:grid-cols-4">
        <div>
          <label htmlFor="report-from" className="field-label">
            Arrivals from
          </label>
          <Input
            id="report-from"
            type="date"
            value={from}
            onChange={(event) => setFrom(event.target.value)}
            className="h-11 rounded-none border-2 border-gov-black bg-white text-[16px]"
          />
        </div>
        <div>
          <label htmlFor="report-to" className="field-label">
            Arrivals to
          </label>
          <Input
            id="report-to"
            type="date"
            value={to}
            onChange={(event) => setTo(event.target.value)}
            className="h-11 rounded-none border-2 border-gov-black bg-white text-[16px]"
          />
        </div>
        <div>
          <label htmlFor="report-status" className="field-label">
            Status
          </label>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger
              id="report-status"
              className="h-11 rounded-none border-2 border-gov-black bg-white text-[16px]"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              {STATUS_ORDER.map((status) => (
                <SelectItem key={status} value={status}>
                  {status}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex items-end">
          <Button
            type="button"
            onClick={exportCsv}
            disabled={parcels.length === 0}
            className="btn-gov h-11 w-full gap-2 px-4 text-[15px] font-bold"
          >
            <Download className="h-4 w-4" />
            Export CSV
          </Button>
        </div>
      </div>

      <section className="mt-8">
        <h2 className="text-[19px] font-bold text-gov-black">Parcel activity</h2>
        <div className="mt-3 overflow-x-auto border border-gov-grey">
          <table className="data-table">
            <thead>
              <tr>
                <th scope="col">Reference</th>
                <th scope="col">Recipient</th>
                <th scope="col">Status</th>
                <th scope="col" className="hidden md:table-cell">
                  Accepted by
                </th>
                <th scope="col" className="hidden md:table-cell">
                  Arrived
                </th>
                <th scope="col" className="hidden md:table-cell">
                  Collected
                </th>
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr>
                  <td colSpan={6} className="py-6 text-gov-mid-grey">
                    Loading report…
                  </td>
                </tr>
              )}
              {!loading && parcels.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-6 text-gov-mid-grey">
                    No parcels in this period.
                  </td>
                </tr>
              )}
              {!loading &&
                parcels.map((parcel) => (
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
                    <td>
                      <StatusBadge status={parcel.status} />
                    </td>
                    <td className="hidden md:table-cell">{parcel.accepted_by}</td>
                    <td className="hidden text-gov-mid-grey md:table-cell">
                      {formatDateTime(parcel.arrival_date)}
                    </td>
                    <td className="hidden text-gov-mid-grey md:table-cell">
                      {parcel.collection_date ? formatDateTime(parcel.collection_date) : "—"}
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="mt-10">
        <h2 className="text-[19px] font-bold text-gov-black">Supervisor corrections</h2>
        <div className="mt-3 overflow-x-auto border border-gov-grey">
          <table className="data-table">
            <thead>
              <tr>
                <th scope="col">When</th>
                <th scope="col" className="hidden md:table-cell">
                  Supervisor
                </th>
                <th scope="col" className="hidden md:table-cell">
                  Record
                </th>
                <th scope="col">Changed</th>
                <th scope="col">Reason</th>
              </tr>
            </thead>
            <tbody>
              {!loading && audits.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-6 text-gov-mid-grey">
                    No corrections have been made.
                  </td>
                </tr>
              )}
              {audits.map((record) => (
                <tr key={record.id}>
                  <td className="text-gov-mid-grey">{formatDateTime(record.changed_date)}</td>
                  <td className="hidden md:table-cell">{record.supervisor_name}</td>
                  <td className="hidden font-mono text-[14px] md:table-cell">
                    {record.target_reference || "—"}
                  </td>
                  <td>{record.changed_fields}</td>
                  <td>{record.reason}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}