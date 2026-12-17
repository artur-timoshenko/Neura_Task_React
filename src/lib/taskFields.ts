import type { Database } from "@/integrations/supabase/types";
import { workingElapsedMs } from "@/lib/workingTime";

type Task = Database["public"]["Tables"]["tasks"]["Row"];

/**
 * Columns needed to render kanban cards / board lists.
 * `description` is intentionally excluded — it is the heaviest column and is
 * only needed when a task is opened.
 */
export const TASK_LIST_FIELDS =
  "id,title,status,user_id,created_by,created_at,updated_at,priority,direction,task_type,task_code,in_progress_at,completed_at,complexity,paused_at,paused_total_ms,board,buyer_id";

/** Board rows never carry `description`. */
export type BoardTask = Omit<Task, "description"> & { description?: string | null };

/** Columns needed for user pickers / name maps. */
export const PROFILE_LIST_FIELDS = "id,name,email,avatar_url,tags,banned,created_at,updated_at";

/** Cutoff (ISO) for the 14-day archive rule. */
export function archiveCutoffIso(daysAgo = 14) {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return d.toISOString();
}

type TimerFields = Pick<Task, "in_progress_at" | "paused_at" | "paused_total_ms">;

/**
 * Closes an open pause into paused_total_ms. The timer counts working hours only, so the pause
 * must too; time paused before the task was started is not on the timer at all.
 */
export function closePause(task: TimerFields, now = Date.now()): Pick<Task, "paused_at" | "paused_total_ms"> {
  const pausedMs = task.paused_at && task.in_progress_at
    ? workingElapsedMs(Math.max(Date.parse(task.paused_at), Date.parse(task.in_progress_at)), now)
    : 0;
  return { paused_at: null, paused_total_ms: Number(task.paused_total_ms || 0) + pausedMs };
}

/**
 * On Hold stops the task timer: entering it opens a pause (unless one is already open),
 * leaving it, or submitting/finishing a paused task, closes the pause.
 */
export function holdTimerUpdates(
  task: (Pick<Task, "status"> & TimerFields) | undefined,
  status: Task["status"],
  now = Date.now(),
): Partial<Pick<Task, "paused_at" | "paused_total_ms">> {
  if (!task || task.status === status) return {};
  if (status === "on_hold") return task.paused_at ? {} : { paused_at: new Date(now).toISOString() };
  const closes = task.status === "on_hold" || status === "review" || status === "done";
  return closes && task.paused_at ? closePause(task, now) : {};
}

/** A task is archived when it is done and its reference date is older than the cutoff. */
export function isArchived(t: Pick<Task, "status" | "completed_at" | "created_at">, cutoffMs: number) {
  if (t.status !== "done") return false;
  const ref = t.completed_at ? new Date(t.completed_at).getTime() : new Date(t.created_at).getTime();
  return ref < cutoffMs;
}
