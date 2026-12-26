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
import { useAuth } from "@/lib/AuthContext";
import { changeStatus, staffName } from "@/lib/custody";

export default function CollectionDialog({ parcel, open, onOpenChange, onDone }) {
  const { user } = useAuth();
  const [collectorName, setCollectorName] = useState("");
  const [collectorType, setCollectorType] = useState("Recipient");
  const [confirmation, setConfirmation] = useState("");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setCollectorName(parcel?.recipient_name || "");
      setCollectorType("Recipient");
      setConfirmation("");
      setNotes("");
      setError("");
      setSaving(false);
    }
  }, [open, parcel]);

  const submit = async (event) => {
    event.preventDefault();
    if (!collectorName.trim()) {
      setError("Enter who collected the parcel.");
      return;
    }
    if (!confirmation.trim()) {
      setError("Record the confirmation or signature reference.");
      return;
    }
    setSaving(true);
    try {
      const collectedAt = new Date().toISOString();
      await base44.entities.CollectionRecord.create({
        parcel_id: parcel.id,
        parcel_reference: parcel.reference,
        collector_name: collectorName.trim(),
        collector_type: collectorType,
        collected_by: staffName(user),
        collected_by_email: user?.email || "",
        collected_date: collectedAt,
        confirmation: confirmation.trim(),
        notes: notes.trim(),
      });
      await changeStatus({
        parcel,
        newStatus: "Collected",
        staff: user,
        notes: `Handed to ${collectorName.trim()} (${collectorType.toLowerCase()})`,
        extra: { collection_date: collectedAt },
      });
      onOpenChange(false);
      onDone();
    } catch {
      setError("The collection could not be saved. Try again.");
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-xl overflow-y-auto rounded-none border-2 border-gov-black">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold text-gov-black">Record the collection</DialogTitle>
          <DialogDescription>
            {parcel?.reference}. This ends the parcel&apos;s custody and cannot be undone.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} className="space-y-5">
          <div>
            <label htmlFor="collector-name" className="field-label">
              Collected by
            </label>
            <Input
              id="collector-name"
              value={collectorName}
              onChange={(event) => setCollectorName(event.target.value)}
              className="h-11 rounded-none border-2 border-gov-black text-[16px]"
            />
          </div>

          <fieldset>
            <legend className="field-label">Relationship</legend>
            <div className="flex flex-wrap gap-4">
              {["Recipient", "Authorised representative"].map((option) => (
                <label key={option} className="flex items-center gap-2 text-[15px] text-gov-black">
                  <input
                    type="radio"
                    name="collector-type"
                    value={option}
                    checked={collectorType === option}
                    onChange={() => setCollectorType(option)}
                    className="h-4 w-4 accent-[#1d70b8]"
                  />
                  {option}
                </label>
              ))}
            </div>
          </fieldset>

          <div>
            <label htmlFor="confirmation" className="field-label">
              Confirmation or signature reference
            </label>
            <p className="field-hint">
              Ask the collector to type their full name, or record the signature sheet reference.
            </p>
            <Input
              id="confirmation"
              value={confirmation}
              onChange={(event) => setConfirmation(event.target.value)}
              className="h-11 rounded-none border-2 border-gov-black text-[16px]"
              placeholder="Typed name or signature sheet number"
            />
          </div>

          <div>
            <label htmlFor="collection-notes" className="field-label">
              Notes (optional)
            </label>
            <Textarea
              id="collection-notes"
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              rows={2}
              className="rounded-none border-2 border-gov-black text-[16px]"
            />
          </div>

          {error && (
            <p className="border-l-4 border-gov-red bg-[#fdf3f1] p-3 text-[15px] font-semibold text-gov-black">
              {error}
            </p>
          )}

          <div className="flex flex-wrap gap-3 border-t border-gov-grey pt-4">
            <Button type="submit" disabled={saving} className="btn-gov h-11 px-6 text-[16px] font-bold">
              {saving ? "Saving…" : "Confirm collection"}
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