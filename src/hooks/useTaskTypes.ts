import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

const SETTINGS_KEY = "task_types";
const QUERY_KEY = ["site_settings", SETTINGS_KEY] as const;

/** A task type and its step-by-step instruction (one step per line). */
export type TaskType = { name: string; steps: string };

const DEFAULT_TYPES: TaskType[] = [
  { name: "Дип", steps: "" },
  { name: "Озвучка", steps: "" },
  { name: "Аватар", steps: "" },
];

export type TutorialStep = { title: string; note: string };

/**
 * One step per line: "Title — note" (or "Title - note"). Drops empty lines and
 * manual "1." / "1)" / "-" prefixes; the note is optional.
 */
export function tutorialSteps(text: string | null | undefined): TutorialStep[] {
  return (text ?? "")
    .split("\n")
    .map((line) => line.trim().replace(/^(\d+[.)]|[-•*])\s*/, "").trim())
    .filter(Boolean)
    .map((line) => {
      const [title, ...rest] = line.split(/\s+[—–-]\s+/);
      return { title: title.trim(), note: rest.join(" — ").trim() };
    });
}

async function fetchTaskTypes(): Promise<TaskType[]> {
  const { data } = await supabase.from("site_settings").select("value").eq("key", SETTINGS_KEY).maybeSingle();
  if (!data?.value) return DEFAULT_TYPES;
  try {
    const parsed = JSON.parse(data.value);
    if (Array.isArray(parsed)) return parsed.filter((t) => t && typeof t.name === "string");
  } catch {
    /* fall through */
  }
  return DEFAULT_TYPES;
}

export function useTaskTypes() {
  const qc = useQueryClient();
  const { data } = useQuery({ queryKey: QUERY_KEY, queryFn: fetchTaskTypes, staleTime: 5 * 60_000 });

  // Same upsert pattern as useDirections; throws so the caller can show the error.
  const save = async (types: TaskType[]) => {
    const value = JSON.stringify(types);
    const { data: existing, error: readError } = await supabase.from("site_settings").select("id").eq("key", SETTINGS_KEY).maybeSingle();
    if (readError) throw readError;
    const { error } = existing
      ? await supabase.from("site_settings").update({ value, updated_at: new Date().toISOString() } as any).eq("key", SETTINGS_KEY)
      : await supabase.from("site_settings").insert({ key: SETTINGS_KEY, value } as any);
    if (error) throw error;
    qc.setQueryData(QUERY_KEY, types);
  };

  return { taskTypes: data ?? DEFAULT_TYPES, save };
}
