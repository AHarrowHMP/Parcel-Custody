export const PARCEL_STATUS = {
  ACCEPTED: "Accepted",
  AWAITING_SEARCH: "Awaiting Search",
  SEARCHED: "Searched",
  HELD: "Held for Review",
  READY: "Ready to Collect",
  COLLECTED: "Collected",
  REFUSED: "Refused",
};

export const STATUS_ORDER = [
  PARCEL_STATUS.ACCEPTED,
  PARCEL_STATUS.AWAITING_SEARCH,
  PARCEL_STATUS.SEARCHED,
  PARCEL_STATUS.HELD,
  PARCEL_STATUS.READY,
  PARCEL_STATUS.COLLECTED,
  PARCEL_STATUS.REFUSED,
];

export const STATUS_META = {
  [PARCEL_STATUS.ACCEPTED]: {
    tone: "bg-[#d2e2f1] text-[#0b3c5d] border-[#1d70b8]",
    description: "Recorded at reception. Not yet searched.",
  },
  [PARCEL_STATUS.AWAITING_SEARCH]: {
    tone: "bg-[#fff4d6] text-[#594a00] border-[#b58800]",
    description: "Queued for a search by staff.",
  },
  [PARCEL_STATUS.SEARCHED]: {
    tone: "bg-[#d5ece1] text-[#005a30] border-[#00703c]",
    description: "Search complete. Awaiting release to collect.",
  },
  [PARCEL_STATUS.HELD]: {
    tone: "bg-[#fbe0dc] text-[#8c2312] border-[#d4351c]",
    description: "Search raised an exception. Supervisor decision needed.",
  },
  [PARCEL_STATUS.READY]: {
    tone: "bg-[#d4eeec] text-[#0f5b55] border-[#28a197]",
    description: "Approved and waiting for the recipient to collect.",
  },
  [PARCEL_STATUS.COLLECTED]: {
    tone: "bg-[#f3f2f1] text-[#383f43] border-[#b1b4b6]",
    description: "Handed over. Custody of this parcel has ended.",
  },
  [PARCEL_STATUS.REFUSED]: {
    tone: "bg-[#0b0c0c] text-white border-[#0b0c0c]",
    description: "Not permitted. Returned or disposed of under local rules.",
  },
};

export const PARCEL_TYPES = [
  "Letter",
  "Small parcel",
  "Large parcel",
  "Food parcel",
  "Clothing",
  "Books and media",
  "Other",
];

export const SEARCH_CHECKS = [
  { key: "packaging", label: "Packaging intact and sealed as declared" },
  { key: "contents", label: "Contents match the sender declaration" },
  { key: "prohibited", label: "No prohibited or unauthorised items" },
  { key: "correspondence", label: "No unauthorised correspondence or cash" },
  { key: "xray", label: "Item passed through the X-ray or hand search" },
];

export const SEARCH_OUTCOMES = ["Passed", "Exceptions found", "Refused"];

export function statusTone(status) {
  return STATUS_META[status]?.tone || "bg-[#f3f2f1] text-[#383f43] border-[#b1b4b6]";
}

export function formatDateTime(value) {
  if (!value) return "Not recorded";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Not recorded";
  return date.toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Europe/London",
  });
}

export function formatDate(value) {
  if (!value) return "Not recorded";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Not recorded";
  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Europe/London",
  });
}