import { describe, expect, it } from "vitest";
import { ANALYTICS_OPT_IN, loadSavedState, SEED_CLEANUP, type AppState } from "@/lib/store";
import { getGem } from "@/lib/gems";

describe("supervisor analytics sharing is opt-in", () => {
  it("is off for a brand-new learner", () => {
    expect(loadSavedState({}).settings.analytics).toBe(false);
  });

  it("switches the old default (on) off once for existing learners, keeping their other settings", () => {
    const old = { migrations: [SEED_CLEANUP], settings: { learnerName: "Sam", analytics: true } } as unknown as Partial<AppState>;
    const s = loadSavedState(old);
    expect(s.settings.analytics).toBe(false);
    expect(s.settings.learnerName).toBe("Sam");
    expect(s.migrations).toContain(ANALYTICS_OPT_IN);
  });

  it("keeps a learner's later choice to share", () => {
    const chosen = { migrations: [SEED_CLEANUP, ANALYTICS_OPT_IN], settings: { analytics: true } } as unknown as Partial<AppState>;
    expect(loadSavedState(chosen).settings.analytics).toBe(true);
  });
});

describe("learner-facing review status", () => {
  it("does not label Quick Gems as pending review", () => {
    expect(getGem("type-2-diabetes-review")?.reviewed).not.toMatch(/pending/i);
  });
});
