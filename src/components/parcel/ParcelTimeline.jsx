import StatusBadge from "@/components/StatusBadge";
import { formatDateTime } from "@/lib/parcelStatus";

export default function ParcelTimeline({ events }) {
  if (!events || events.length === 0) {
    return <p className="text-[15px] text-gov-mid-grey">No custody events recorded yet.</p>;
  }

  return (
    <ol className="relative ml-1 border-l-2 border-gov-grey">
      {events.map((event) => (
        <li key={event.id} className="relative pb-5 pl-5">
          <span className="absolute -left-[7px] top-2 h-3 w-3 rounded-full border-2 border-white bg-gov-blue" />
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={event.new_status} />
            {event.previous_status && (
              <span className="text-[13px] text-gov-mid-grey">from {event.previous_status}</span>
            )}
          </div>
          <p className="mt-1 text-[13px] text-gov-mid-grey">
            {formatDateTime(event.event_date)} · {event.staff_name}
          </p>
          {event.reason_notes && (
            <p className="mt-1 text-[15px] text-gov-black">{event.reason_notes}</p>
          )}
        </li>
      ))}
    </ol>
  );
}