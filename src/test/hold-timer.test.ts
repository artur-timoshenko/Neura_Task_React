import { describe, expect, it } from "vitest";
import { holdTimerUpdates } from "@/lib/taskFields";
import { workingElapsedMs } from "@/lib/workingTime";

describe("On Hold stops the task timer", () => {
  // Kyiv is UTC+2 here, so 10:00–19:00 working hours are 08:00Z–17:00Z.
  const now = Date.parse("2026-11-29T12:00:00Z");
  const started = "2026-11-29T08:00:00Z";
  const min = 60 * 1000;

  it("opens a pause when a running task goes on hold", () => {
    expect(holdTimerUpdates({ status: "in_progress", in_progress_at: started, paused_at: null, paused_total_ms: 0 }, "on_hold", now))
      .toEqual({ paused_at: "2026-11-29T12:00:00.000Z" });
  });

  it("keeps an already open manual pause", () => {
    expect(holdTimerUpdates({ status: "in_progress", in_progress_at: started, paused_at: "2026-11-29T11:00:00Z", paused_total_ms: 0 }, "on_hold", now)).toEqual({});
  });

  it("adds the hold time to paused_total_ms when leaving hold", () => {
    expect(holdTimerUpdates({ status: "on_hold", in_progress_at: started, paused_at: "2026-11-29T11:30:00Z", paused_total_ms: 1000 }, "in_progress", now))
      .toEqual({ paused_at: null, paused_total_ms: 1000 + 30 * min });
  });

  it("resumes from the frozen value after a hold that spans nights", () => {
    const heldAt = "2026-11-29T13:34:00Z"; // 5:34 of work
    const resumedAt = Date.parse("2026-12-01T09:00:00Z");
    const frozen = workingElapsedMs(Date.parse(started), Date.parse(heldAt));
    expect(frozen).toBe((5 * 60 + 34) * min);
    const upd = holdTimerUpdates({ status: "on_hold", in_progress_at: started, paused_at: heldAt, paused_total_ms: 0 }, "in_progress", resumedAt);
    const elapsed = (at: number) => workingElapsedMs(Date.parse(started), at) - upd.paused_total_ms!;
    expect(elapsed(resumedAt)).toBe(frozen);
    expect(elapsed(resumedAt + 10 * min)).toBe(frozen + 10 * min);
  });

  it("does not subtract a hold that happened before work started", () => {
    expect(holdTimerUpdates({ status: "on_hold", in_progress_at: null, paused_at: "2026-11-29T11:00:00Z", paused_total_ms: 0 }, "in_progress", now))
      .toEqual({ paused_at: null, paused_total_ms: 0 });
  });

  it("closes a manual pause when the task is submitted", () => {
    expect(holdTimerUpdates({ status: "in_progress", in_progress_at: started, paused_at: "2026-11-29T11:30:00Z", paused_total_ms: 0 }, "review", now))
      .toEqual({ paused_at: null, paused_total_ms: 30 * min });
  });

  it("does nothing for unrelated status changes", () => {
    expect(holdTimerUpdates({ status: "todo", in_progress_at: null, paused_at: null, paused_total_ms: 0 }, "in_progress", now)).toEqual({});
  });
});
