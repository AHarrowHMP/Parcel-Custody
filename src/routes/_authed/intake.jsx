import { useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Camera, ScanLine } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import LabelScanner from "@/components/LabelScanner";
import { useAuth } from "@/lib/AuthContext";
import { usePrisonSettings } from "@/lib/prisonSettings";
import { PARCEL_TYPES, formatDateTime } from "@/lib/parcelStatus";
import { buildReference, recordEvent, staffName } from "@/lib/custody";

export const Route = createFileRoute("/_authed/intake")({
  head: () => ({ meta: [{ title: "Record a parcel arrival · Parcel Custody" }] }),
  component: IntakePage,
});

const EMPTY = {
  reference: "",
  recipient_name: "",
  prisoner_number: "",
  sender: "",
  parcel_type: "Small parcel",
  notes: "",
};

function IntakePage() {
  const { user } = useAuth();
  const { settings } = usePrisonSettings();
  const navigate = useNavigate();
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [acceptedAt] = useState(() => new Date().toISOString());

  const update = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  const submit = async (event) => {
    event.preventDefault();
    const next = {};
    if (!form.reference.trim()) next.reference = "Scan the label or enter the parcel reference";
    if (!form.recipient_name.trim()) next.recipient_name = "Enter the name of the recipient";
    if (!form.sender.trim()) next.sender = "Enter who sent the parcel";
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setSaving(true);
    try {
      const reference = form.reference.trim();
      const existing = await base44.entities.Parcel.filter({ reference }, { limit: 1 });
      if ((existing.items || []).length > 0) {
        setErrors({ reference: "This reference is already on the parcel register" });
        setSaving(false);
        return;
      }

      const parcel = await base44.entities.Parcel.create({
        reference,
        recipient_name: form.recipient_name.trim(),
        prisoner_number: form.prisoner_number.trim(),
        sender: form.sender.trim(),
        parcel_type: form.parcel_type,
        notes: form.notes.trim(),
        status: "Accepted",
        arrival_date: new Date().toISOString(),
        accepted_by: staffName(user),
        accepted_by_email: user?.email || "",
      });

      await recordEvent({
        parcel,
        previousStatus: "",
        newStatus: "Accepted",
        staff: user,
        notes: "Parcel accepted at reception",
      });

      navigate({ to: "/parcels/$parcelId", params: { parcelId: parcel.id } });
    } catch {
      setErrors({ form: "The parcel could not be saved. Check the details and try again." });
      setSaving(false);
    }
  };

  return (
    <div className="app-container py-8">
      <h1 className="text-[32px] font-bold tracking-tight text-gov-black sm:text-[38px]">
        Record a parcel arrival
      </h1>
      <p className="mt-2 max-w-2xl text-[17px] text-gov-mid-grey">
        Scan the parcel label or type the details. The accepting staff member, date and time are
        recorded automatically.
      </p>

      <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_300px]">
        <form onSubmit={submit} noValidate className="space-y-6">
          <div className="panel p-5">
            <label htmlFor="reference" className="field-label">
              Parcel reference or label barcode
            </label>
            <p className="field-hint">
              Scan the label with the device camera, or type the reference from the label.
            </p>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Input
                id="reference"
                value={form.reference}
                onChange={(event) => update("reference", event.target.value)}
                placeholder="OAK-2026-0412"
                className={`h-11 rounded-none border-2 font-mono text-[16px] ${
                  errors.reference ? "border-gov-red" : "border-gov-black"
                }`}
                autoComplete="off"
              />
              <Button
                type="button"
                onClick={() => setScanning(true)}
                className="btn-secondary h-11 shrink-0 gap-2 px-4 text-[15px] font-bold"
              >
                <Camera className="h-4 w-4" />
                Scan label
              </Button>
              <Button
                type="button"
                onClick={() => update("reference", buildReference(settings.prison_code))}
                className="btn-secondary h-11 shrink-0 gap-2 px-4 text-[15px] font-bold"
              >
                <ScanLine className="h-4 w-4" />
                Generate
              </Button>
            </div>
            {errors.reference && (
              <p className="mt-2 border-l-4 border-gov-red pl-2 text-sm font-semibold text-gov-red">
                {errors.reference}
              </p>
            )}
          </div>

          <div className="panel space-y-5 p-5">
            <div>
              <label htmlFor="recipient_name" className="field-label">
                Recipient name
              </label>
              <Input
                id="recipient_name"
                value={form.recipient_name}
                onChange={(event) => update("recipient_name", event.target.value)}
                className={`h-11 rounded-none border-2 text-[16px] ${
                  errors.recipient_name ? "border-gov-red" : "border-gov-black"
                }`}
                autoComplete="off"
              />
              {errors.recipient_name && (
                <p className="mt-2 border-l-4 border-gov-red pl-2 text-sm font-semibold text-gov-red">
                  {errors.recipient_name}
                </p>
              )}
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label htmlFor="prisoner_number" className="field-label">
                  Prison number
                </label>
                <Input
                  id="prisoner_number"
                  value={form.prisoner_number}
                  onChange={(event) => update("prisoner_number", event.target.value)}
                  placeholder="A1234BC"
                  className="h-11 rounded-none border-2 border-gov-black font-mono text-[16px]"
                  autoComplete="off"
                />
              </div>
              <div>
                <label htmlFor="parcel_type" className="field-label">
                  Parcel type
                </label>
                <Select value={form.parcel_type} onValueChange={(value) => update("parcel_type", value)}>
                  <SelectTrigger
                    id="parcel_type"
                    className="h-11 rounded-none border-2 border-gov-black text-[16px]"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {PARCEL_TYPES.map((type) => (
                      <SelectItem key={type} value={type}>
                        {type}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div>
              <label htmlFor="sender" className="field-label">
                Sender
              </label>
              <Input
                id="sender"
                value={form.sender}
                onChange={(event) => update("sender", event.target.value)}
                placeholder="Name or organisation on the label"
                className={`h-11 rounded-none border-2 text-[16px] ${
                  errors.sender ? "border-gov-red" : "border-gov-black"
                }`}
                autoComplete="off"
              />
              {errors.sender && (
                <p className="mt-2 border-l-4 border-gov-red pl-2 text-sm font-semibold text-gov-red">
                  {errors.sender}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="notes" className="field-label">
                Reception notes (optional)
              </label>
              <Textarea
                id="notes"
                value={form.notes}
                onChange={(event) => update("notes", event.target.value)}
                rows={3}
                className="rounded-none border-2 border-gov-black text-[16px]"
                placeholder="Anything visible on arrival, for example damaged packaging"
              />
            </div>
          </div>

          {errors.form && (
            <p className="border-l-4 border-gov-red bg-[#fdf3f1] p-3 text-[15px] font-semibold text-gov-black">
              {errors.form}
            </p>
          )}

          <div className="flex flex-wrap gap-3">
            <Button
              type="submit"
              disabled={saving}
              className="btn-gov h-11 px-6 text-[16px] font-bold"
            >
              {saving ? "Saving…" : "Accept parcel"}
            </Button>
            <Button
              type="button"
              onClick={() => {
                setForm(EMPTY);
                setErrors({});
              }}
              className="btn-secondary h-11 px-6 text-[16px] font-bold"
            >
              Clear form
            </Button>
          </div>
        </form>

        <aside className="panel h-fit p-5">
          <h2 className="text-[16px] font-bold text-gov-black">Recorded automatically</h2>
          <dl className="mt-3 space-y-3 text-[15px]">
            <div>
              <dt className="text-[13px] uppercase tracking-wide text-gov-mid-grey">Accepted by</dt>
              <dd className="font-semibold text-gov-black">{staffName(user)}</dd>
            </div>
            <div>
              <dt className="text-[13px] uppercase tracking-wide text-gov-mid-grey">Date and time</dt>
              <dd className="font-semibold text-gov-black">{formatDateTime(acceptedAt)}</dd>
            </div>
            <div>
              <dt className="text-[13px] uppercase tracking-wide text-gov-mid-grey">Status on save</dt>
              <dd className="font-semibold text-gov-black">Accepted</dd>
            </div>
          </dl>
          <p className="mt-4 border-t border-gov-grey pt-3 text-[13px] text-gov-mid-grey">
            A custody event is created the moment the parcel is accepted. It cannot be edited later.
          </p>
        </aside>
      </div>

      <LabelScanner
        open={scanning}
        onOpenChange={setScanning}
        onDetected={(value) => update("reference", value)}
      />
    </div>
  );
}