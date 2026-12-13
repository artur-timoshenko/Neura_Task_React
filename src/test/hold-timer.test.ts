import { describe, expect, it } from "vitest";
import { holdTimerUpdates } from "@/lib/taskFields";

describe("On Hold stops the task timer", () => {
  const now = Date.parse("2026-11-29T12:00:00Z");

  it("opens a pause when a running task goes on hold", () => {
    expect(holdTimerUpdates({ status: "in_progress", paused_at: null, paused_total_ms: 0 }, "on_hold", now))
      .toEqual({ paused_at: "2026-11-29T12:00:00.000Z" });
  });

  it("keeps an already open manual pause", () => {
    expect(holdTimerUpdates({ status: "in_progress", paused_at: "2026-11-29T11:00:00Z", paused_total_ms: 0 }, "on_hold", now)).toEqual({});
  });

  it("adds the hold time to paused_total_ms when leaving hold", () => {
    expect(holdTimerUpdates({ status: "on_hold", paused_at: "2026-11-29T11:30:00Z", paused_total_ms: 1000 }, "in_progress", now))
      .toEqual({ paused_at: null, paused_total_ms: 1000 + 30 * 60 * 1000 });
  });

  it("does nothing for unrelated status changes", () => {
    expect(holdTimerUpdates({ status: "todo", paused_at: null, paused_total_ms: 0 }, "in_progress", now)).toEqual({});
  });
});
