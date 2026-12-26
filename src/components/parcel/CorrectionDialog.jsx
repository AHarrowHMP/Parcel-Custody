import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { PARCEL_TYPES } from "@/lib/parcelStatus";
import { staffName } from "@/lib/custody";
import { useAuth } from "@/lib/AuthContext";

const FIELDS = [
  { key: "recipient_name", label: "Recipient name" },
  { key: "prisoner_number", label: "Prison number" },
  { key: "sender", label: "Sender" },
  { key: "parcel_type", label: "Parcel type", type: "select" },
  { key: "notes", label: "Reception notes", type: "textarea" },
];

export default function CorrectionDialog({ parcel, open, onOpenChange, onDone }) {
  const { user } = useAuth();
  const [values, setValues] = useState({});
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open && parcel) {
      setValues({
        recipient_name: parcel.recipient_name || "",
        prisoner_number: parcel.prisoner_number || "",
        sender: parcel.sender || "",
        parcel_type: parcel.parcel_type || "Other",
        notes: parcel.notes || "",
      });
      setReason("");
      setError("");
      setSaving(false);
    }
  }, [open, parcel]);

  const submit = async (event) => {
    event.preventDefault();
    if (!reason.trim()) {
      setError("A reason is required for every correction.");
      return;
    }
    const patch = {};
    const changes = [];
    FIELDS.forEach((field) => {
      const before = parcel[field.key] || "";
      const after = values[field.key] || "";
      if (before !== after) {
        patch[field.key] = after;
        changes.push(`${field.label}: "${before || "blank"}" to "${after || "blank"}"`);
      }
    });
    if (changes.length === 0) {
      setError("Nothing has changed on this parcel.");
      return;
    }

    setSaving(true);
    try {
      await base44.entities.Parcel.update(parcel.id, patch);
      await base44.entities.AuditRecord.create({
        target_type: "Parcel",
        target_id: parcel.id,
        target_reference: parcel.reference,
        changed_fields: changes.join("; "),
        supervisor_name: staffName(user),
        supervisor_email: user?.email || "",
        changed_date: new Date().toISOString(),
        reason: reason.trim(),
      });
      onOpenChange(false);
      onDone();
    } catch {
      setError("The correction could not be saved. Try again.");
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-xl overflow-y-auto rounded-none border-2 border-gov-black">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold text-gov-black">Correct parcel details</DialogTitle>
          <DialogDescription>
            {parcel?.reference}. The original record is kept in the audit trail.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} className="space-y-4">
          {FIELDS.map((field) => (
            <div key={field.key}>
              <label htmlFor={`correct-${field.key}`} className="field-label">
                {field.label}
              </label>
              {field.type === "select" ? (
                <select
                  id={`correct-${field.key}`}
                  value={values[field.key] || ""}
                  onChange={(event) =>
                    setValues((prev) => ({ ...prev, [field.key]: event.target.value }))
                  }
                  className="h-11 w-full rounded-none border-2 border-gov-black bg-white px-3 text-[16px]"
                >
                  {PARCEL_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </select>
              ) : field.type === "textarea" ? (
                <Textarea
                  id={`correct-${field.key}`}
                  value={values[field.key] || ""}
                  onChange={(event) =>
                    setValues((prev) => ({ ...prev, [field.key]: event.target.value }))
                  }
                  rows={2}
                  className="rounded-none border-2 border-gov-black text-[16px]"
                />
              ) : (
                <Input
                  id={`correct-${field.key}`}
                  value={values[field.key] || ""}
                  onChange={(event) =>
                    setValues((prev) => ({ ...prev, [field.key]: event.target.value }))
                  }
                  className="h-11 rounded-none border-2 border-gov-black text-[16px]"
                />
              )}
            </div>
          ))}

          <div>
            <label htmlFor="correction-reason" className="field-label">
              Reason for the correction
            </label>
            <p className="field-hint">Required. This is stored with your name and the time.</p>
            <Textarea
              id="correction-reason"
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              rows={2}
              className="rounded-none border-2 border-gov-black text-[16px]"
              placeholder="For example: recipient name misspelled at intake"
            />
          </div>

          {error && (
            <p className="border-l-4 border-gov-red bg-[#fdf3f1] p-3 text-[15px] font-semibold text-gov-black">
              {error}
            </p>
          )}

          <div className="flex flex-wrap gap-3 border-t border-gov-grey pt-4">
            <Button type="submit" disabled={saving} className="btn-gov h-11 px-6 text-[16px] font-bold">
              {saving ? "Saving…" : "Save correction"}
            </Button>
            <Button
              type="button"
              onClick={() => onOpenChange(false)}
              className="btn-secondary h-11 px-6 text-[16px] font-bold"
            >
              Cancel
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}