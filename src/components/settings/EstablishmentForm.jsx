import { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/lib/AuthContext";
import { staffName } from "@/lib/custody";
import { DEFAULT_SETTINGS, saveSettings } from "@/lib/prisonSettings";

export default function EstablishmentForm({ record, onSaved }) {
  const { user } = useAuth();
  const [form, setForm] = useState({
    prison_name: "",
    prison_code: "",
    governor_name: "",
    local_rules: "",
  });
  const [checks, setChecks] = useState([]);
  const [newCheck, setNewCheck] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const merged = { ...DEFAULT_SETTINGS, ...(record || {}) };
    setForm({
      prison_name: merged.prison_name || "",
      prison_code: merged.prison_code || "",
      governor_name: merged.governor_name || "",
      local_rules: merged.local_rules || "",
    });
    const map = { ...DEFAULT_SETTINGS.search_checks, ...((record && record.search_checks) || {}) };
    setChecks(Object.entries(map).map(([key, label]) => ({ key, label })));
  }, [record]);

  const update = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  const addCheck = () => {
    const label = newCheck.trim();
    if (!label) return;
    setChecks((prev) => [...prev, { key: `check_${Math.random().toString(36).slice(2, 8)}`, label }]);
    setNewCheck("");
  };

  const save = async (event) => {
    event.preventDefault();
    setMessage("");
    setError("");
    if (!form.prison_name.trim()) {
      setError("Enter the establishment name.");
      return;
    }
    setSaving(true);
    try {
      const search_checks = checks.reduce((all, check) => {
        const label = check.label.trim();
        return label ? { ...all, [check.key]: label } : all;
      }, {});
      const saved = await saveSettings({
        prison_name: form.prison_name.trim(),
        prison_code: (form.prison_code.trim() || DEFAULT_SETTINGS.prison_code).toUpperCase(),
        governor_name: form.governor_name.trim(),
        local_rules: form.local_rules.trim(),
        search_checks,
        updated_by: staffName(user),
      });
      setMessage("Establishment settings saved.");
      onSaved(saved);
    } catch {
      setError("The settings could not be saved. Only a manager can change them.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={save} className="mt-6 space-y-6">
      <div className="panel space-y-5 p-5">
        <h2 className="text-[17px] font-bold text-gov-black">Establishment</h2>
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="prison-name" className="field-label">
              Prison name
            </label>
            <Input
              id="prison-name"
              value={form.prison_name}
              onChange={(event) => update("prison_name", event.target.value)}
              className="h-11 rounded-none border-2 border-gov-black text-[16px]"
            />
          </div>
          <div>
            <label htmlFor="prison-code" className="field-label">
              Prison code
            </label>
            <p className="field-hint">Used at the start of a generated parcel reference.</p>
            <Input
              id="prison-code"
              value={form.prison_code}
              onChange={(event) => update("prison_code", event.target.value)}
              maxLength={6}
              className="h-11 rounded-none border-2 border-gov-black font-mono text-[16px] uppercase"
            />
          </div>
        </div>
        <div>
          <label htmlFor="governor-name" className="field-label">
            Governor (optional)
          </label>
          <Input
            id="governor-name"
            value={form.governor_name}
            onChange={(event) => update("governor_name", event.target.value)}
            className="h-11 rounded-none border-2 border-gov-black text-[16px]"
          />
        </div>
        <div>
          <label htmlFor="local-rules" className="field-label">
            Establishment parcel rules
          </label>
          <p className="field-hint">Shown to every member of staff on the parcel operations page.</p>
          <Textarea
            id="local-rules"
            value={form.local_rules}
            onChange={(event) => update("local_rules", event.target.value)}
            rows={5}
            className="rounded-none border-2 border-gov-black text-[16px]"
            placeholder="For example: no cash, no tobacco, food parcels only from an approved retailer."
          />
        </div>
      </div>

      <div className="panel space-y-4 p-5">
        <div>
          <h2 className="text-[17px] font-bold text-gov-black">Search checklist</h2>
          <p className="mt-1 text-[15px] text-gov-mid-grey">
            The checks staff must answer for every parcel search.
          </p>
        </div>

        <ul className="space-y-3">
          {checks.map((check, index) => (
            <li key={check.key} className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <Input
                value={check.label}
                onChange={(event) =>
                  setChecks((prev) =>
                    prev.map((item, itemIndex) =>
                      itemIndex === index ? { ...item, label: event.target.value } : item
                    )
                  )
                }
                aria-label={`Search check ${index + 1}`}
                className="h-11 rounded-none border-2 border-gov-black text-[16px]"
              />
              <Button
                type="button"
                onClick={() => setChecks((prev) => prev.filter((item) => item.key !== check.key))}
                className="btn-secondary h-11 shrink-0 gap-2 px-4 text-[15px] font-bold"
              >
                <Trash2 className="h-4 w-4" />
                Remove
              </Button>
            </li>
          ))}
          {checks.length === 0 && (
            <li className="text-[15px] text-gov-mid-grey">
              No checks yet. The default checks are used until one is added.
            </li>
          )}
        </ul>

        <div className="flex flex-col gap-2 border-t border-gov-grey pt-4 sm:flex-row sm:items-end">
          <div className="flex-1">
            <label htmlFor="new-check" className="field-label">
              Add a check
            </label>
            <Input
              id="new-check"
              value={newCheck}
              onChange={(event) => setNewCheck(event.target.value)}
              placeholder="For example: no mobile phones or SIM cards"
              className="h-11 rounded-none border-2 border-gov-black text-[16px]"
            />
          </div>
          <Button
            type="button"
            onClick={addCheck}
            className="btn-secondary h-11 shrink-0 gap-2 px-4 text-[15px] font-bold"
          >
            <Plus className="h-4 w-4" />
            Add check
          </Button>
        </div>
      </div>

      {message && (
        <p className="border-l-4 border-gov-green bg-white p-3 text-[15px] font-semibold text-gov-black">
          {message}
        </p>
      )}
      {error && (
        <p className="border-l-4 border-gov-red bg-[#fdf3f1] p-3 text-[15px] font-semibold text-gov-black">
          {error}
        </p>
      )}

      <Button type="submit" disabled={saving} className="btn-gov h-11 px-6 text-[16px] font-bold">
        {saving ? "Saving…" : "Save settings"}
      </Button>
    </form>
  );
}