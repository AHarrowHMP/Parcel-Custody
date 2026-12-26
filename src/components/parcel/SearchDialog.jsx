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
import { useAuth } from "@/lib/AuthContext";
import { usePrisonSettings } from "@/lib/prisonSettings";
import { SEARCH_OUTCOMES } from "@/lib/parcelStatus";
import { changeStatus, staffName } from "@/lib/custody";

export default function SearchDialog({ parcel, open, onOpenChange, onDone }) {
  const { user } = useAuth();
  const { checks } = usePrisonSettings();
  const [responses, setResponses] = useState({});
  const [outcome, setOutcome] = useState("Passed");
  const [exceptions, setExceptions] = useState("");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setResponses({});
      setOutcome("Passed");
      setExceptions("");
      setNotes("");
      setError("");
      setSaving(false);
    }
  }, [open]);

  const submit = async (event) => {
    event.preventDefault();
    if (checks.some((check) => !responses[check.key])) {
      setError("Answer every check before completing the search.");
      return;
    }
    if (outcome !== "Passed" && !exceptions.trim()) {
      setError("Record what the exception was.");
      return;
    }
    setSaving(true);
    try {
      await base44.entities.SearchChecklist.create({
        parcel_id: parcel.id,
        parcel_reference: parcel.reference,
        responses,
        outcome,
        exceptions: exceptions.trim(),
        notes: notes.trim(),
        searched_by: staffName(user),
        searched_by_email: user?.email || "",
        search_date: new Date().toISOString(),
      });
      await changeStatus({
        parcel,
        newStatus: outcome === "Passed" ? "Searched" : "Held for Review",
        staff: user,
        notes: `Search completed: ${outcome}`,
        extra: { search_outcome: outcome },
      });
      onOpenChange(false);
      onDone();
    } catch {
      setError("The search could not be saved. Try again.");
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto rounded-none border-2 border-gov-black">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold text-gov-black">Record the search</DialogTitle>
          <DialogDescription>
            {parcel?.reference} · {parcel?.recipient_name}. Your name, date and time are recorded.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} className="space-y-5">
          <div className="space-y-4">
            {checks.map((check) => (
              <fieldset key={check.key} className="border-b border-gov-grey pb-3">
                <legend className="text-[15px] font-semibold text-gov-black">{check.label}</legend>
                <div className="mt-2 flex flex-wrap gap-5">
                  {["Yes", "No", "N/A"].map((option) => (
                    <label key={option} className="flex items-center gap-2 text-[15px] text-gov-black">
                      <input
                        type="radio"
                        name={`check-${check.key}`}
                        value={option}
                        checked={responses[check.key] === option}
                        onChange={() =>
                          setResponses((prev) => ({ ...prev, [check.key]: option }))
                        }
                        className="h-4 w-4 accent-[#1d70b8]"
                      />
                      {option}
                    </label>
                  ))}
                </div>
              </fieldset>
            ))}
          </div>

          <fieldset>
            <legend className="field-label">Search outcome</legend>
            <div className="flex flex-wrap gap-4">
              {SEARCH_OUTCOMES.map((option) => (
                <label key={option} className="flex items-center gap-2 text-[15px] text-gov-black">
                  <input
                    type="radio"
                    name="outcome"
                    value={option}
                    checked={outcome === option}
                    onChange={() => setOutcome(option)}
                    className="h-4 w-4 accent-[#1d70b8]"
                  />
                  {option}
                </label>
              ))}
            </div>
          </fieldset>

          {outcome !== "Passed" && (
            <div>
              <label htmlFor="exceptions" className="field-label">
                What was the exception?
              </label>
              <Textarea
                id="exceptions"
                value={exceptions}
                onChange={(event) => setExceptions(event.target.value)}
                rows={3}
                className="rounded-none border-2 border-gov-black text-[16px]"
                placeholder="For example: prohibited item found, contents did not match the declaration"
              />
            </div>
          )}

          <div>
            <label htmlFor="search-notes" className="field-label">
              Search notes (optional)
            </label>
            <Textarea
              id="search-notes"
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
              {saving ? "Saving…" : "Complete search"}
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