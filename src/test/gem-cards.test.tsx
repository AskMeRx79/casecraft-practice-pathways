import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";

vi.mock("@tanstack/react-router", () => ({
  Link: ({ children, to }: { children: React.ReactNode; to: string }) => <a href={to}>{children}</a>,
}));

import { parseEmphasis, plainText } from "@/lib/emphasis";
import { boxTone, gems, getGem, hasDetail, splitItems, stepLabel } from "@/lib/gems";
import { partVisible } from "@/lib/topics";
import { Emphasis } from "@/components/Emphasis";
import { GemSheet } from "@/components/GemSheet";

describe("bold emphasis syntax", () => {
  it("parses **text** into bold segments and leaves an unpaired marker literal", () => {
    expect(parseEmphasis("Offer **atorvastatin 20 mg** daily")).toEqual([
      { text: "Offer ", bold: false }, { text: "atorvastatin 20 mg", bold: true }, { text: " daily", bold: false },
    ]);
    expect(parseEmphasis("a **b")).toEqual([{ text: "a **b", bold: false }]);
    expect(parseEmphasis("**x** and **y** **z")).toEqual([{ text: "x", bold: true }, { text: " and ", bold: false }, { text: "y", bold: true }, { text: " **z", bold: false }]);
    expect(plainText("**QRISK3 ≥10%** → offer")).toBe("QRISK3 ≥10% → offer");
  });

  it("never interprets markup in the data as HTML", () => {
    const { container } = render(<Emphasis text={'**<img src=x onerror="alert(1)">** <script>alert(2)</script>'} />);
    expect(container.querySelector("img, script")).toBeNull();
    expect(container.querySelector("strong")?.textContent).toBe('<img src=x onerror="alert(1)">');
    expect(container.textContent).toContain("<script>alert(2)</script>");
  });

  it("uses balanced markers in every Gem string", () => {
    const strings = JSON.stringify(gems).match(/"(?:[^"\\]|\\.)*"/g) ?? [];
    for (const s of strings) expect((s.match(/\*\*/g) ?? []).length % 2, s).toBe(0);
  });
});

describe("Gem tones and detail rules", () => {
  it("maps tones: alert boxes are refer, untoned boxes are neutral", () => {
    for (const g of gems) for (const b of g.boxes) {
      if (b.alert) expect(boxTone(b)).toBe("refer");
      if (!b.tone && !b.alert) expect(boxTone(b)).toBe("neutral");
    }
    const lipids = getGem("lipids-on-one-screen")!;
    expect(lipids.boxes.map(boxTone)).toEqual(["neutral", "do", "do", "do", "check", "do", "refer", "do"]);
    expect(getGem("hypertension-assessment")!.boxes.map(boxTone)).toEqual(["neutral", "neutral", "neutral", "refer", "check", "do", "do", "check"]);
  });

  it("shows 2–3 bullets by default but never hides a red-flag bullet", () => {
    for (const g of gems) for (const b of g.boxes) {
      if (b.kind !== "list") continue;
      const { shown, more } = splitItems(b);
      expect([...shown, ...more]).toEqual(b.items);
      if (boxTone(b) === "refer") expect(more).toHaveLength(0);
      else expect(shown.length).toBeLessThanOrEqual(b.visible ?? 3);
    }
  });

  it("derives the step strip from box titles", () => {
    expect(getGem("hypertension-assessment")!.boxes.map(stepLabel)).toContain("First step");
    expect(getGem("lipids-on-one-screen")!.boxes.map(stepLabel)).toEqual(["Assess", "Primary prevention", "Lifestyle", "Secondary prevention", "Check at 2–3 months", "Next steps", "Red flags", "Drugs & doses"]);
  });

  it("keeps the Lipids primary-prevention bullets short with the exception in the detail", () => {
    const b = getGem("lipids-on-one-screen")!.boxes[1]!;
    expect(b.items).toEqual(["**QRISK3 ≥10%** → offer **atorvastatin 20 mg**", "**Below 10%** → **lifestyle first**", "Share **absolute risk**; decide together"]);
    expect(b.detail?.[0]).toMatch(/still be offered below 10%.*NICE NG238 1\.6/);
  });
});

describe("Gem sheet", () => {
  // GemSheet defaults to the learner view, which shows only released cards (all of Lipids, Lifestyle included).
  const lipids = { ...getGem("lipids-on-one-screen")! };
  lipids.boxes = lipids.boxes.filter((b) => partVisible(b, "learner"));

  it("renders cards with bold key words and every detail region collapsed by default", () => {
    const { container } = render(<GemSheet g={lipids} />);
    expect(container.querySelectorAll("[data-gem-tone]")).toHaveLength(lipids.boxes.length);
    expect(container.querySelector("[data-gem-tone='refer']")).not.toBeNull();
    expect([...container.querySelectorAll("strong")].map((s) => s.textContent)).toContain("atorvastatin 20 mg");
    const toggles = screen.getAllByRole("button", { expanded: false });
    expect(toggles).toHaveLength(lipids.boxes.filter(hasDetail).length);
    for (const t of toggles) {
      const region = document.getElementById(t.getAttribute("aria-controls")!)!;
      expect(region).not.toBeVisible();
    }
    expect(screen.queryByText(/still be offered below 10%/)).not.toBeVisible();
    expect(container.querySelector("[data-draft-badge]")).toBeNull();
    const steps = screen.getByRole("navigation", { name: "Steps on this sheet" });
    expect(within(steps).getAllByRole("button")).toHaveLength(lipids.boxes.length);
  });

  it("opens one card's detail, then Expand all and Collapse all", () => {
    render(<GemSheet g={lipids} />);
    const primary = document.getElementById("gem-box-2-detail")!;
    expect(primary).toHaveAttribute("aria-label", "Primary prevention: detail");
    expect(primary).not.toBeVisible();
    // Primary prevention and the released Lifestyle card both have a "Why & exceptions" toggle: open the first.
    const whyToggles = screen.getAllByRole("button", { name: "Why & exceptions" });
    expect(whyToggles.map((t) => t.getAttribute("aria-controls"))).toEqual(["gem-box-2-detail", "gem-box-3-detail"]);
    fireEvent.click(whyToggles[0]!);
    expect(primary).toBeVisible();
    expect(document.getElementById("gem-box-3-detail")).not.toBeVisible();
    expect(screen.getByText(/still be offered below 10%/)).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Expand all" }));
    for (const r of document.querySelectorAll("[data-gem-detail]")) expect(r).toBeVisible();
    expect(screen.getAllByRole("button", { expanded: true }).length).toBe(lipids.boxes.filter(hasDetail).length);
    fireEvent.click(screen.getByRole("button", { name: "Collapse all" }));
    expect(primary).not.toBeVisible();
  });
});
