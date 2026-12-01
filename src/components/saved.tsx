"use client";
import { useMemo, useSyncExternalStore } from "react";
import { Heart } from "lucide-react";
import { useHydrated } from "./use-hydrated";
const KEY = "values-saved-concepts-v1";
function subscribe(listener: () => void) {
  window.addEventListener("storage", listener);
  window.addEventListener("values:saved", listener);
  return () => {
    window.removeEventListener("storage", listener);
    window.removeEventListener("values:saved", listener);
  };
}
function snapshot() {
  try {
    return localStorage.getItem(KEY) ?? "[]";
  } catch {
    return "[]";
  }
}
export function useSaved() {
  const raw = useSyncExternalStore(subscribe, snapshot, () => "[]");
  const ids: string[] = useMemo(() => {
    try {
      const v: unknown = JSON.parse(raw);
      return Array.isArray(v)
        ? v
            .filter((x): x is string => typeof x === "string" && x.length < 100)
            .slice(0, 64)
        : [];
    } catch {
      return [];
    }
  }, [raw]);
  return {
    ids,
    toggle(id: string) {
      try {
        const current: unknown = JSON.parse(snapshot());
        const list: string[] = Array.isArray(current)
          ? current.filter((x): x is string => typeof x === "string")
          : [];
        localStorage.setItem(
          KEY,
          JSON.stringify(
            list.includes(id)
              ? list.filter((x) => x !== id)
              : [...list, id].slice(-64),
          ),
        );
        window.dispatchEvent(new Event("values:saved"));
      } catch {
        window.alert(
          "Your browser could not save this collection. Check your storage settings.",
        );
      }
    },
  };
}
export function SaveButton({
  id,
  label = false,
}: {
  id: string;
  label?: boolean;
}) {
  const { ids, toggle } = useSaved();
  const saved = ids.includes(id);
  const hydrated = useHydrated();
  return (
    <button
      disabled={!hydrated}
      className={label ? "button button-outline" : "save-button"}
      onClick={() => toggle(id)}
      aria-label={saved ? "Remove from saved collection" : "Save to collection"}
      aria-pressed={saved}
      title={saved ? "Saved" : "Save for later"}
    >
      <Heart
        size={label ? 18 : 17}
        fill={saved ? "currentColor" : "none"}
        strokeWidth={1.6}
      />
      {label &&
        (saved ? "Saved to your collection" : "Save to your collection")}
    </button>
  );
}
export function SavedCount() {
  const { ids } = useSaved();
  return ids.length ? <span className="count-dot">{ids.length}</span> : null;
}
