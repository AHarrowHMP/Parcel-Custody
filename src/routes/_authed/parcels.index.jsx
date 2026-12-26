import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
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
import { PARCEL_STATUS, STATUS_ORDER, formatDateTime } from "@/lib/parcelStatus";

export const Route = createFileRoute("/_authed/parcels/")({
  head: () => ({ meta: [{ title: "Parcel queue · Parcel Custody" }] }),
  validateSearch: (search) => ({
    status: typeof search.status === "string" ? search.status : undefined,
  }),
  component: ParcelQueuePage,
});

const PAGE_SIZE = 25;

function ParcelQueuePage() {
  const searchParams = Route.useSearch();
  const [statusFilter, setStatusFilter] = useState(searchParams.status || "all");
  const [staffFilter, setStaffFilter] = useState("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [staffOptions, setStaffOptions] = useState([]);
  const [parcels, setParcels] = useState([]);
  const [cursor, setCursor] = useState(null);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);

  useEffect(() => {
    setStatusFilter(searchParams.status || "all");
  }, [searchParams.status]);

  useEffect(() => {
    let active = true;
    base44.entities.Parcel.list({ distinct: "accepted_by" }).then((result) => {
      if (active) setStaffOptions((result.items || []).filter(Boolean).sort());
    });
    return () => {
      active = false;
    };
  }, []);

  const buildQuery = () => {
    const query = {};
    if (statusFilter !== "all") query.status = statusFilter;
    if (staffFilter !== "all") query.accepted_by = staffFilter;
    if (from || to) {
      query.arrival_date = {};
      if (from) query.arrival_date.$gte = `${from}T00:00:00.000Z`;
      if (to) query.arrival_date.$lte = `${to}T23:59:59.999Z`;
    }
    if (searchTerm.trim()) {
      const term = searchTerm.trim();
      query.$or = [
        { reference: { $regex: term } },
        { recipient_name: { $regex: term } },
        { prisoner_number: { $regex: term } },
        { sender: { $regex: term } },
      ];
    }
    return query;
  };

  useEffect(() => {
    let active = true;
    setLoading(true);
    const load = async () => {
      try {
        const page = await base44.entities.Parcel.filter(buildQuery(), {
          sort: "-arrival_date",
          limit: PAGE_SIZE,
        });
        if (!active) return;
        setParcels(page.items || []);
        setCursor(page.next_cursor || null);
        setHasMore(!!page.has_more);
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [statusFilter, staffFilter, from, to, searchTerm]);

  const loadMore = async () => {
    setLoadingMore(true);
    try {
      const page = await base44.entities.Parcel.filter(buildQuery(), {
        sort: "-arrival_date",
        limit: PAGE_SIZE,
        cursor,
      });
      setParcels((prev) => [...prev, ...(page.items || [])]);
      setCursor(page.next_cursor || null);
      setHasMore(!!page.has_more);
    } finally {
      setLoadingMore(false);
    }
  };

  const clearFilters = () => {
    setStatusFilter("all");
    setStaffFilter("all");
    setFrom("");
    setTo("");
    setSearchInput("");
    setSearchTerm("");
  };

  return (
    <div className="app-container py-8">
      <h1 className="text-[32px] font-bold tracking-tight text-gov-black sm:text-[38px]">
        Parcel queue
      </h1>
      <p className="mt-2 text-[17px] text-gov-mid-grey">
        Search the register and open a parcel to record the next custody action.
      </p>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          setSearchTerm(searchInput);
        }}
        className="mt-6 border border-gov-grey bg-gov-light-grey p-4"
      >
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
          <div className="lg:col-span-2">
            <label htmlFor="queue-search" className="field-label">
              Search by reference, recipient or sender
            </label>
            <div className="flex gap-2">
              <Input
                id="queue-search"
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="OAK-2026-0412, Whitmore, Amazon"
                className="h-11 rounded-none border-2 border-gov-black bg-white text-[16px]"
              />
              <Button type="submit" className="btn-gov h-11 px-5 text-[15px] font-bold">
                Search
              </Button>
            </div>
          </div>
          <div>
            <label htmlFor="queue-status" className="field-label">
              Status
            </label>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger
                id="queue-status"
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
          <div>
            <label htmlFor="queue-staff" className="field-label">
              Accepted by
            </label>
            <Select value={staffFilter} onValueChange={setStaffFilter}>
              <SelectTrigger
                id="queue-staff"
                className="h-11 rounded-none border-2 border-gov-black bg-white text-[16px]"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All staff</SelectItem>
                {staffOptions.map((name) => (
                  <SelectItem key={name} value={name}>
                    {name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <label htmlFor="queue-from" className="field-label">
              Arrivals from
            </label>
            <Input
              id="queue-from"
              type="date"
              value={from}
              onChange={(event) => setFrom(event.target.value)}
              className="h-11 rounded-none border-2 border-gov-black bg-white text-[16px]"
            />
          </div>
          <div>
            <label htmlFor="queue-to" className="field-label">
              Arrivals to
            </label>
            <Input
              id="queue-to"
              type="date"
              value={to}
              onChange={(event) => setTo(event.target.value)}
              className="h-11 rounded-none border-2 border-gov-black bg-white text-[16px]"
            />
          </div>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-4">
          <button type="button" onClick={clearFilters} className="gov-link text-[15px] font-semibold">
            Clear filters
          </button>
          {statusFilter === PARCEL_STATUS.HELD && (
            <span className="border-l-4 border-gov-red bg-white px-2 py-1 text-[13px] font-semibold text-gov-black">
              Showing parcels held for supervisor review
            </span>
          )}
        </div>
      </form>

      <div className="mt-6 overflow-x-auto border border-gov-grey">
        <table className="data-table">
          <thead>
            <tr>
              <th scope="col">Reference</th>
              <th scope="col">Recipient</th>
              <th scope="col" className="hidden md:table-cell">
                Type
              </th>
              <th scope="col">Status</th>
              <th scope="col" className="hidden md:table-cell">
                Accepted by
              </th>
              <th scope="col" className="hidden md:table-cell">
                Arrived
              </th>
              <th scope="col">
                <span className="sr-only">Open</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr>
                <td colSpan={7} className="py-6 text-gov-mid-grey">
                  Loading parcels…
                </td>
              </tr>
            )}
            {!loading && parcels.length === 0 && (
              <tr>
                <td colSpan={7} className="py-6 text-gov-mid-grey">
                  No parcels match these filters.{" "}
                  <Link to="/intake" className="gov-link">
                    Record a parcel arrival
                  </Link>
                  .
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
                  <td>
                    <span className="block font-semibold">{parcel.recipient_name}</span>
                    {parcel.prisoner_number && (
                      <span className="font-mono text-[13px] text-gov-mid-grey">
                        {parcel.prisoner_number}
                      </span>
                    )}
                  </td>
                  <td className="hidden md:table-cell">{parcel.parcel_type}</td>
                  <td>
                    <StatusBadge status={parcel.status} />
                  </td>
                  <td className="hidden md:table-cell">{parcel.accepted_by}</td>
                  <td className="hidden text-gov-mid-grey md:table-cell">
                    {formatDateTime(parcel.arrival_date)}
                  </td>
                  <td>
                    <Link
                      to="/parcels/$parcelId"
                      params={{ parcelId: parcel.id }}
                      className="gov-link text-[14px] font-semibold"
                    >
                      Open
                    </Link>
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-[14px] text-gov-mid-grey">
          {loading ? "" : `${parcels.length} parcel${parcels.length === 1 ? "" : "s"} shown`}
        </p>
        {hasMore && (
          <Button
            type="button"
            onClick={loadMore}
            disabled={loadingMore}
            className="btn-secondary h-10 px-4 text-[15px] font-bold"
          >
            {loadingMore ? "Loading…" : "Load more parcels"}
          </Button>
        )}
      </div>
    </div>
  );
}