import { statusTone } from "@/lib/parcelStatus";

export default function StatusBadge({ status, className = "" }) {
  return (
    <span
      className={`inline-block whitespace-nowrap border-l-4 px-2 py-0.5 text-[13px] font-bold ${statusTone(
        status
      )} ${className}`}
    >
      {status || "Unknown"}
    </span>
  );
}