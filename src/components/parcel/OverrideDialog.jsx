import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAuth } from "@/lib/AuthContext";
import { PARCEL_STATUS, STATUS_ORDER } from "@/lib/parcelStatus";
import { changeStatus, staffName } from "@/lib/custody";

export default function OverrideDialog({ parcel, open, onOpenChange, onDone }) {
  const { user } = useAuth();
  const [status, setStatus] = useState(parcel?.status || PARCEL_STATUS.ACCEPTED);
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setStatus(parcel?.status || PARCEL_STATUS.ACCEPTED);
      setReason("");
      setError("");
      setSaving(false);
    }
  }, [open, parcel]);

  const submit = async (event) => {
    event.preventDefault();
    if (status === parcel?.status) {
      setError("Choose a different status to override.");
      return;
    }
    if (!reason.trim()) {
      setError("Record why the status is being changed.");
      return;
    }
    setSaving(true);
    try {
      await changeStatus({
        parcel,
        newStatus: status,
        staff: user,
        notes: `Supervisor override: ${reason.trim()}`,
        extra: status === PARCEL_STATUS.COLLECTED ? { collection_date: new Date().toISOString() } : {},
      });
      await base44.entities.AuditRecord.create({
        target_type: "Parcel",
        target_id: parcel.id,
        target_reference: parcel.reference,
        changed_fields: `Status: ${parcel.status} to ${status}`,
        supervisor_name: staffName(user),
        supervisor_email: user?.email || "",
        changed_date: new Date().toISOString(),
        reason: reason.trim(),
      });
      onOpenChange(false);
      onDone();
    } catch {
      setError("The override could not be saved. Try again.");
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-xl overflow-y-auto rounded-none border-2 border-gov-black">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold text-gov-black">Supervisor override</DialogTitle>
          <DialogDescription>
            {parcel?.reference}. Move this parcel to any status. The change and your reason are added
            to the audit trail.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} className="space-y-5">
          <div>
            <label htmlFor="override-status" className="field-label">
              New status
            </label>
            <Select value={status} onValueChange={setStatus}>
              <SelectTrigger
                id="override-status"
                className="h-11 rounded-none border-2 border-gov-black text-[16px]"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {STATUS_ORDER.map((option) => (
                  <SelectItem key={option} value={option}>
                    {option}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <label htmlFor="override-reason" className="field-label">
              Reason for the change
            </label>
            <Textarea
              id="override-reason"
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              rows={3}
              className="rounded-none border-2 border-gov-black text-[16px]"
              placeholder="For example: released after the governor's decision"
            />
          </div>

          {error && (
            <p className="border-l-4 border-gov-red bg-[#fdf3f1] p-3 text-[15px] font-semibold text-gov-black">
              {error}
            </p>
          )}

          <div className="flex flex-wrap gap-3 border-t border-gov-grey pt-4">
            <Button type="submit" disabled={saving} className="btn-gov h-11 px-6 text-[16px] font-bold">
              {saving ? "Saving…" : "Save override"}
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