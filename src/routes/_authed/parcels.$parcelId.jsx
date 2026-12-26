import { useCallback, useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, CheckCircle2, ClipboardCheck, Search, ShieldAlert } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import StatusBadge from "@/components/StatusBadge";
import ParcelTimeline from "@/components/parcel/ParcelTimeline";
import SearchDialog from "@/components/parcel/SearchDialog";
import CollectionDialog from "@/components/parcel/CollectionDialog";
import CorrectionDialog from "@/components/parcel/CorrectionDialog";
import OverrideDialog from "@/components/parcel/OverrideDialog";
import { useAuth } from "@/lib/AuthContext";
import { usePrisonSettings } from "@/lib/prisonSettings";
import { isSupervisor as canSupervise } from "@/lib/roles";
import { PARCEL_STATUS, formatDateTime } from "@/lib/parcelStatus";
import { changeStatus } from "@/lib/custody";

export const Route = createFileRoute("/_authed/parcels/$parcelId")({
  head: () => ({ meta: [{ title: "Parcel record · Parcel Custody" }] }),
  component: ParcelDetailPage,
});

function Field({ label, children }) {
  return (
    <div>
      <dt className="text-[13px] uppercase tracking-wide text-gov-mid-grey">{label}</dt>
      <dd className="mt-0.5 text-[15px] font-semibold text-gov-black">{children || "Not recorded"}</dd>
    </div>
  );
}

function Panel({ title, children, actions }) {
  return (
    <section className="panel mt-6 p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-[17px] font-bold text-gov-black">{title}</h2>
        {actions}
      </div>
      <div className="mt-3">{children}</div>
    </section>
  );
}

function ParcelDetailPage() {
  const { parcelId } = Route.useParams();
  const { user } = useAuth();
  const supervisor = canSupervise(user);
  const { checks } = usePrisonSettings();
  const [parcel, setParcel] = useState(null);
  const [events, setEvents] = useState([]);
  const [searchRecord, setSearchRecord] = useState(null);
  const [collection, setCollection] = useState(null);
  const [corrections, setCorrections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [dialog, setDialog] = useState(null);
  const [refuseOpen, setRefuseOpen] = useState(false);

  const load = useCallback(async () => {
    try {
      const record = await base44.entities.Parcel.get(parcelId);
      setParcel(record);
      const [eventPage, searchPage, collectionPage, auditPage] = await Promise.all([
        base44.entities.ParcelEvent.filter({ parcel_id: parcelId }, { sort: "event_date", limit: 100 }),
        base44.entities.SearchChecklist.filter(
          { parcel_id: parcelId },
          { sort: "-search_date", limit: 1 }
        ),
        base44.entities.CollectionRecord.filter(
          { parcel_id: parcelId },
          { sort: "-collected_date", limit: 1 }
        ),
        base44.entities.AuditRecord.filter({ target_id: parcelId }, { sort: "-changed_date", limit: 20 }),
      ]);
      setEvents(eventPage.items || []);
      setSearchRecord((searchPage.items || [])[0] || null);
      setCollection((collectionPage.items || [])[0] || null);
      setCorrections(auditPage.items || []);
    } catch {
      setParcel(null);
    } finally {
      setLoading(false);
    }
  }, [parcelId]);

  useEffect(() => {
    load();
  }, [load]);

  const moveTo = async (newStatus, notes) => {
    setBusy(true);
    try {
      await changeStatus({ parcel, newStatus, staff: user, notes });
      await load();
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="app-container py-8">
        <p className="border border-gov-grey p-4 text-[15px] text-gov-mid-grey">
          Loading the parcel record…
        </p>
      </div>
    );
  }

  if (!parcel) {
    return (
      <div className="app-container py-8">
        <h1 className="text-[28px] font-bold text-gov-black">Parcel not found</h1>
        <p className="mt-2 text-[17px] text-gov-mid-grey">
          This record is not on the register, or you do not have access to it.
        </p>
        <Link to="/parcels" className="gov-link mt-4 inline-block text-[16px] font-semibold">
          Back to parcel queue
        </Link>
      </div>
    );
  }

  const renderActions = () => {
    if (parcel.status === PARCEL_STATUS.ACCEPTED) {
      return (
        <Button
          disabled={busy}
          onClick={() => moveTo(PARCEL_STATUS.AWAITING_SEARCH, "Moved to the search queue")}
          className="btn-gov h-11 w-full px-4 text-[16px] font-bold"
        >
          Move to awaiting search
        </Button>
      );
    }
    if (parcel.status === PARCEL_STATUS.AWAITING_SEARCH) {
      return (
        <Button
          onClick={() => setDialog("search")}
          className="btn-gov h-11 w-full gap-2 px-4 text-[16px] font-bold"
        >
          <Search className="h-4 w-4" />
          Start search
        </Button>
      );
    }
    if (parcel.status === PARCEL_STATUS.SEARCHED) {
      return (
        <Button
          disabled={busy}
          onClick={() => moveTo(PARCEL_STATUS.READY, "Search passed, released for collection")}
          className="btn-gov h-11 w-full gap-2 px-4 text-[16px] font-bold"
        >
          <ClipboardCheck className="h-4 w-4" />
          Mark ready to collect
        </Button>
      );
    }
    if (parcel.status === PARCEL_STATUS.HELD) {
      if (!supervisor) {
        return (
          <p className="border-l-4 border-gov-red bg-[#fdf3f1] p-3 text-[15px] text-gov-black">
            This parcel raised a search exception. A supervisor must decide before it can be released.
          </p>
        );
      }
      return (
        <div className="space-y-3">
          <Button
            disabled={busy}
            onClick={() => moveTo(PARCEL_STATUS.READY, "Released by supervisor after review")}
            className="btn-gov h-11 w-full px-4 text-[16px] font-bold"
          >
            Release for collection
          </Button>
          <Button
            disabled={busy}
            onClick={() => setRefuseOpen(true)}
            className="h-11 w-full bg-gov-red px-4 text-[16px] font-bold text-white hover:bg-[#a92c16]"
          >
            Refuse parcel
          </Button>
        </div>
      );
    }
    if (parcel.status === PARCEL_STATUS.READY) {
      return (
        <Button
          onClick={() => setDialog("collect")}
          className="btn-gov h-11 w-full gap-2 px-4 text-[16px] font-bold"
        >
          <CheckCircle2 className="h-4 w-4" />
          Record collection
        </Button>
      );
    }
    return (
      <p className="text-[15px] text-gov-mid-grey">
        No further custody actions. This parcel is closed.
      </p>
    );
  };

  return (
    <div className="app-container py-8">
      <Link to="/parcels" className="gov-link inline-flex items-center gap-1 text-[15px] font-semibold">
        <ArrowLeft className="h-4 w-4" />
        Back to parcel queue
      </Link>

      <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-mono text-[26px] font-bold tracking-tight text-gov-black sm:text-[32px]">
            {parcel.reference}
          </h1>
          <p className="mt-1 text-[17px] text-gov-mid-grey">
            {parcel.recipient_name}
            {parcel.prisoner_number ? ` · ${parcel.prisoner_number}` : ""}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <StatusBadge status={parcel.status} />
          {supervisor && (
            <div className="flex flex-wrap items-center gap-2">
              <Button
                onClick={() => setDialog("correct")}
                className="btn-secondary h-11 px-3 text-[14px] font-bold"
              >
                Correct details
              </Button>
              <Button
                onClick={() => setDialog("override")}
                className="btn-secondary h-11 px-3 text-[14px] font-bold"
              >
                Override status
              </Button>
            </div>
          )}
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div>
          <section className="panel p-5">
            <h2 className="text-[17px] font-bold text-gov-black">Parcel details</h2>
            <dl className="mt-4 grid gap-4 sm:grid-cols-2">
              <Field label="Recipient">{parcel.recipient_name}</Field>
              <Field label="Prison number">{parcel.prisoner_number}</Field>
              <Field label="Sender">{parcel.sender}</Field>
              <Field label="Parcel type">{parcel.parcel_type}</Field>
              <Field label="Accepted by">{parcel.accepted_by}</Field>
              <Field label="Accepted on">{formatDateTime(parcel.arrival_date)}</Field>
              {parcel.notes && (
                <div className="sm:col-span-2">
                  <dt className="text-[13px] uppercase tracking-wide text-gov-mid-grey">
                    Reception notes
                  </dt>
                  <dd className="mt-0.5 text-[15px] text-gov-black">{parcel.notes}</dd>
                </div>
              )}
            </dl>
          </section>

          <Panel title="Custody history">
            <ParcelTimeline events={events} />
          </Panel>

          {searchRecord && (
            <Panel title="Search record">
              <p className="text-[14px] text-gov-mid-grey">
                {formatDateTime(searchRecord.search_date)} · {searchRecord.searched_by}
              </p>
              <p className="mt-2 inline-block border-l-4 border-gov-black bg-gov-light-grey px-2 py-1 text-[14px] font-bold text-gov-black">
                Outcome: {searchRecord.outcome}
              </p>
              <dl className="mt-4 space-y-1.5">
                {checks.map((check) => (
                  <div key={check.key} className="flex flex-wrap justify-between gap-2 text-[15px]">
                    <dt className="text-gov-black">{check.label}</dt>
                    <dd className="font-bold text-gov-black">
                      {searchRecord.responses?.[check.key] || "—"}
                    </dd>
                  </div>
                ))}
              </dl>
              {searchRecord.exceptions && (
                <p className="mt-3 border-l-4 border-gov-red bg-[#fdf3f1] p-3 text-[15px] text-gov-black">
                  <span className="font-bold">Exception: </span>
                  {searchRecord.exceptions}
                </p>
              )}
              {searchRecord.notes && (
                <p className="mt-3 text-[15px] text-gov-black">{searchRecord.notes}</p>
              )}
            </Panel>
          )}

          {collection && (
            <Panel title="Collection record">
              <dl className="grid gap-4 sm:grid-cols-2">
                <Field label="Collected by">{collection.collector_name}</Field>
                <Field label="Relationship">{collection.collector_type}</Field>
                <Field label="Handed over by">{collection.collected_by}</Field>
                <Field label="Collected on">{formatDateTime(collection.collected_date)}</Field>
                <Field label="Confirmation">{collection.confirmation}</Field>
                <Field label="Notes">{collection.notes}</Field>
              </dl>
            </Panel>
          )}

          {corrections.length > 0 && (
            <Panel title="Supervisor corrections">
              <ul className="space-y-4">
                {corrections.map((record) => (
                  <li key={record.id} className="border-l-4 border-gov-blue pl-3">
                    <p className="text-[13px] text-gov-mid-grey">
                      {formatDateTime(record.changed_date)} · {record.supervisor_name}
                    </p>
                    <p className="mt-1 text-[15px] text-gov-black">{record.changed_fields}</p>
                    <p className="mt-1 text-[14px] text-gov-mid-grey">Reason: {record.reason}</p>
                  </li>
                ))}
              </ul>
            </Panel>
          )}
        </div>

        <aside className="h-fit lg:sticky lg:top-6">
          <section className="border-2 border-gov-black bg-white p-5">
            <h2 className="text-[17px] font-bold text-gov-black">Next action</h2>
            <p className="mt-1 text-[14px] text-gov-mid-grey">
              Current status: {parcel.status}
            </p>
            <div className="mt-4">{renderActions()}</div>
            {parcel.status === PARCEL_STATUS.HELD && (
              <p className="mt-3 flex items-start gap-2 text-[13px] text-gov-mid-grey">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-gov-red" />
                Refusing a parcel ends its custody and is recorded permanently.
              </p>
            )}
          </section>
        </aside>
      </div>

      <SearchDialog
        parcel={parcel}
        open={dialog === "search"}
        onOpenChange={(value) => setDialog(value ? "search" : null)}
        onDone={load}
      />
      <CollectionDialog
        parcel={parcel}
        open={dialog === "collect"}
        onOpenChange={(value) => setDialog(value ? "collect" : null)}
        onDone={load}
      />
      <CorrectionDialog
        parcel={parcel}
        open={dialog === "correct"}
        onOpenChange={(value) => setDialog(value ? "correct" : null)}
        onDone={load}
      />
      <OverrideDialog
        parcel={parcel}
        open={dialog === "override"}
        onOpenChange={(value) => setDialog(value ? "override" : null)}
        onDone={load}
      />

      <AlertDialog open={refuseOpen} onOpenChange={setRefuseOpen}>
        <AlertDialogContent className="rounded-none border-2 border-gov-black">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-xl font-bold text-gov-black">
              Refuse this parcel?
            </AlertDialogTitle>
            <AlertDialogDescription>
              {parcel.reference} will be marked as refused and can no longer be released for
              collection. Your name and the time are recorded.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="btn-secondary rounded-none">Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => moveTo(PARCEL_STATUS.REFUSED, "Refused after supervisor review")}
              className="rounded-none bg-gov-red font-bold text-white hover:bg-[#a92c16]"
            >
              Refuse parcel
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}