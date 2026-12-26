import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { SEARCH_CHECKS } from "@/lib/parcelStatus";

const DEFAULT_CHECKS = SEARCH_CHECKS.reduce(
  (all, check) => ({ ...all, [check.key]: check.label }),
  {}
);

export const DEFAULT_SETTINGS = {
  prison_name: "HMP Oakfield",
  prison_code: "OAK",
  governor_name: "",
  local_rules: "",
  search_checks: DEFAULT_CHECKS,
};

let cache = null;
const listeners = new Set();

function withDefaults(record) {
  return {
    ...DEFAULT_SETTINGS,
    ...(record || {}),
    search_checks: { ...DEFAULT_CHECKS, ...((record && record.search_checks) || {}) },
  };
}

export async function fetchSettingsRecord() {
  const page = await base44.entities.PrisonSettings.list({ limit: 1 });
  return (page.items || [])[0] || null;
}

export async function loadSettings() {
  if (cache) return cache;
  cache = withDefaults(await fetchSettingsRecord());
  return cache;
}

export function clearSettingsCache() {
  cache = null;
}

export async function saveSettings(data) {
  const existing = await fetchSettingsRecord();
  const record = existing
    ? await base44.entities.PrisonSettings.update(existing.id, data)
    : await base44.entities.PrisonSettings.create(data);
  cache = withDefaults(record);
  listeners.forEach((listener) => listener(cache));
  return record;
}

export function checksFrom(settings) {
  const map = settings && settings.search_checks;
  if (!map || Object.keys(map).length === 0) return SEARCH_CHECKS;
  return Object.entries(map).map(([key, label]) => ({ key, label }));
}

export function usePrisonSettings() {
  const [settings, setSettings] = useState(cache || withDefaults(null));
  const [loading, setLoading] = useState(!cache);

  useEffect(() => {
    let active = true;
    listeners.add(setSettings);
    loadSettings()
      .then((value) => {
        if (active) {
          setSettings(value);
          setLoading(false);
        }
      })
      .catch(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
      listeners.delete(setSettings);
    };
  }, []);

  return { settings, checks: checksFrom(settings), loading };
}