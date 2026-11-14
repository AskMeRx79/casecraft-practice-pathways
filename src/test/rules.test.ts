import { describe, it, expect } from "vitest";
import { scoreAttempt, assessmentQuestions } from "@/lib/data";

describe("assessment pass threshold (80%)", () => {
  const correct = assessmentQuestions.map((q) => q.correct);
  it("passes with 4 of 5 correct", () => {
    const a = [...correct]; a[0] = (a[0] + 1) % 4;
    expect(scoreAttempt(a).passed).toBe(true);
  });
  it("fails with 3 of 5 correct", () => {
    const a = [...correct]; a[0] = (a[0] + 1) % 4; a[1] = (a[1] + 1) % 4;
    expect(scoreAttempt(a).passed).toBe(false);
  });
  it("has exactly 5 questions including one transfer scenario", () => {
    expect(assessmentQuestions).toHaveLength(5);
    expect(assessmentQuestions.filter((q) => q.transfer)).toHaveLength(1);
  });
});
