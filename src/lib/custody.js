import { base44 } from "@/api/base44Client";

function capitalise(word) {
  return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
}

// Staff names come from the work email: John.Doe@justice.gov.uk shows as Doe, John.
export function nameFromEmail(email) {
  const local = String(email || "").split("@")[0];
  if (!local) return "";
  const parts = local.split(/[._-]+/).filter(Boolean).map(capitalise);
  if (parts.length === 0) return "";
  if (parts.length === 1) return parts[0];
  return `${parts.slice(1).join(" ")}, ${parts[0]}`;
}

export function staffName(user) {
  return nameFromEmail(user?.email) || user?.full_name || "Unknown staff member";
}

export async function recordEvent({ parcel, previousStatus, newStatus, staff, notes }) {
  return base44.entities.ParcelEvent.create({
    parcel_id: parcel.id,
    parcel_reference: parcel.reference,
    previous_status: previousStatus || "",
    new_status: newStatus,
    staff_name: staffName(staff),
    staff_email: staff?.email || "",
    event_date: new Date().toISOString(),
    reason_notes: notes || "",
  });
}

export async function changeStatus({ parcel, newStatus, staff, notes, extra = {} }) {
  const updated = await base44.entities.Parcel.update(parcel.id, {
    status: newStatus,
    ...extra,
  });
  await recordEvent({
    parcel,
    previousStatus: parcel.status,
    newStatus,
    staff,
    notes,
  });
  return updated;
}

export function buildReference(prisonCode = "OAK") {
  const year = new Date().getFullYear();
  const random = Math.floor(1000 + Math.random() * 9000);
  return `${(prisonCode || "OAK").toUpperCase()}-${year}-${random}`;
}