import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { UK_GUIDANCE_NOTE, UkGuidanceNote } from "@/components/kit";

describe("UK guidance notice for readers in other countries", () => {
  it("names the guidance and says what differs elsewhere, in one short line", () => {
    expect(UK_GUIDANCE_NOTE).toMatch(/UK guidance \(NICE\)/);
    expect(UK_GUIDANCE_NOTE).toMatch(/Thresholds, units and medicines differ in other countries/);
    expect(UK_GUIDANCE_NOTE.split(/\s+/).length).toBeLessThanOrEqual(16);
    render(<UkGuidanceNote />);
    expect(screen.getByText(UK_GUIDANCE_NOTE)).toBeVisible();
  });
});
