import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";

vi.mock("@tanstack/react-router", () => ({
  Link: ({ children, to, className }: { children: React.ReactNode; to: string; className?: string }) => <a className={className} href={to}>{children}</a>,
}));
import { getGem, stepLabel } from "@/lib/gems";
import { DRAFT_BADGE, partIsDraft, partVisible, PENDING_REVIEW } from "@/lib/topics";
import { LIPID_LIFESTYLE_LINE, LIPID_LIFESTYLE_RELEASE, lifestyleLinks, lifestylePoints, lipidLifestyleGovernance, lipidLifestyleLine } from "@/lib/lipid-lifestyle";
import { getNode } from "@/lib/lipid-navigator";
import { GemSheet } from "@/components/GemSheet";

const gem = getGem("lipids-on-one-screen")!;
const box = gem.boxes.find((b) => b.title === "Lifestyle")!;
const plain = (s: string) => s.replace(/\*\*/g, "");
const words = (s: string) => plain(s).split(/\s+/).filter(Boolean).length;

describe("Lipids Gem: Lifestyle card (own release switch, released 28 Nov 2026)", () => {
  it("is a 'do' card right after Primary prevention, ≤25 visible words with bold key words, sources and governance", () => {
    expect(gem.boxes.map(stepLabel).slice(0, 3)).toEqual(["Assess", "Primary prevention", "Lifestyle"]);
    expect(box).toMatchObject({ tone: "do", kind: "list", visible: 4 });
    expect(box.items).toEqual(lifestylePoints.map((p) => p.gem));
    expect(box.items!.length).toBeLessThanOrEqual(4);
    expect(words(box.items!.join(" "))).toBeLessThanOrEqual(25);
    for (const i of box.items!) expect(i).toMatch(/\*\*.+\*\*/);
    expect(box.detail!.join(" ")).toMatch(/olive or rapeseed/);
    expect(box.detail!.join(" ")).toMatch(/fish twice a week.*one oily/);
    expect(box.detail!.join(" ")).toMatch(/3 or more days/);
    expect(box.detail!.join(" ")).toMatch(/not routinely recommend\*\* plant \*\*stanols or sterols/);
    expect(box.detail!.join(" ")).toMatch(/alongside any statin/);
    expect(box.source).toMatch(/NICE NG238.*Chief Medical Officers/);
    expect(lifestyleLinks.map((l) => l.url)).toEqual(expect.arrayContaining(["https://www.nhs.uk/conditions/high-cholesterol/", "https://www.heartuk.org.uk/"]));
    expect(LIPID_LIFESTYLE_RELEASE).toEqual({ status: "approved", on: "2026-11-28" });
    expect(box.governance).toMatchObject({ status: "approved", reviewedBy: "Released by clinical lead, 2026-11-28" });
    for (const k of ["source", "checked", "reviewedBy", "reviewDue"] as const) expect(box.governance![k].length, k).toBeGreaterThan(3);
    expect(partVisible(box, "learner")).toBe(true);
    expect(partIsDraft(box)).toBe(false);
  });

  it("is released to learners by the clinical lead (28 Nov 2026): visible, in the step nav, with no draft badge", () => {
    const { container } = render(<GemSheet g={gem} role="learner" />);
    const card = screen.getByRole("heading", { name: /Lifestyle/ }).closest("[data-gem-tone]") as HTMLElement;
    expect(card).toBeVisible();
    expect(card).toHaveAttribute("data-gem-tone", "do");
    expect(container.textContent).toMatch(/Stop smoking/);
    expect(screen.getByRole("navigation", { name: "Steps on this sheet" }).textContent).toContain("Lifestyle");
    expect(container.querySelectorAll("[data-gem-tone]")).toHaveLength(gem.boxes.length);
    expect(container.querySelector("[data-draft-badge]")).toBeNull();
  });

  it("shows for educators without the draft badge, and its detail (links, source) expands", () => {
    render(<GemSheet g={gem} role="supervisor" />);
    const card = screen.getByRole("heading", { name: /Lifestyle/ }).closest("[data-gem-tone]") as HTMLElement;
    expect(card).toHaveAttribute("data-gem-tone", "do");
    expect(within(card).queryByText(DRAFT_BADGE)).toBeNull();
    const toggle = within(card).getByRole("button", { name: "Why & exceptions" });
    const region = document.getElementById(toggle.getAttribute("aria-controls")!)!;
    expect(region).not.toBeVisible();
    fireEvent.click(toggle);
    expect(region).toBeVisible();
    expect(within(region).getByText(/stanols or sterols/)).toBeVisible();
    expect(within(region).getByRole("link", { name: /NHS: High cholesterol/ })).toHaveAttribute("href", "https://www.nhs.uk/conditions/high-cholesterol/");
    expect(within(region).getByRole("link", { name: /HEART UK/ })).toHaveAttribute("target", "_blank");
  });

  it("the gate still works: a draft switch (via the governance helper) hides it from learners and badges it for educators", () => {
    const draft = { ...box, governance: lipidLifestyleGovernance({ status: "draft" }) };
    expect(draft.governance).toMatchObject({ status: "draft", reviewedBy: PENDING_REVIEW });
    expect(partVisible(draft, "learner")).toBe(false);
    expect(partVisible(draft, "supervisor")).toBe(true);
    expect(partIsDraft(draft)).toBe(true);
    const g = { ...gem, boxes: gem.boxes.map((b) => (b === box ? draft : b)) };
    const l = render(<GemSheet g={g} role="learner" />);
    expect(screen.queryByRole("heading", { name: /Lifestyle/ })).toBeNull();
    expect(l.container.textContent).not.toMatch(/Stop smoking|stanols/);
    expect(screen.getByRole("navigation", { name: "Steps on this sheet" }).textContent).not.toContain("Lifestyle");
    expect(l.container.querySelectorAll("[data-gem-tone]")).toHaveLength(gem.boxes.length - 1);
    expect(l.container.querySelector("[data-draft-badge]")).toBeNull();
    l.unmount();
    const e = render(<GemSheet g={g} role="supervisor" />);
    const card = screen.getByRole("heading", { name: /Lifestyle/ }).closest("[data-gem-tone]") as HTMLElement;
    expect(within(card).getByText(DRAFT_BADGE)).toBeVisible();
    expect([...e.container.querySelectorAll("[data-draft-badge]")].map((x) => x.closest("[data-gem-tone]")?.querySelector("h2")?.textContent)).toEqual(["3Lifestyle"]);
  });

  it("an approved switch records its sign-off date in governance (via the governance helper)", () => {
    expect(lipidLifestyleGovernance()).toMatchObject({ status: "approved", reviewedBy: "Released by clinical lead, 2026-11-28" });
    const released = { ...box, governance: lipidLifestyleGovernance({ status: "approved", on: "2027-02-01" }) };
    expect(released.governance).toMatchObject({ status: "approved", reviewedBy: "Released by clinical lead, 2027-02-01" });
    expect(partVisible(released, "learner")).toBe(true);
    expect(partIsDraft(released)).toBe(false);
  });

  it("feeds the same wording into both Lipids primary-prevention navigator recommendations", () => {
    for (const p of lifestylePoints) expect(LIPID_LIFESTYLE_LINE).toContain(p.short);
    expect(LIPID_LIFESTYLE_LINE).toMatch(/^\*\*Lifestyle for everyone\*\*: \*\*stop smoking\*\*, \*\*cardioprotective diet\*\*, \*\*150 min\/week\*\* activity, \*\*alcohol ≤14 units\/week\*\*$/);
    for (const id of ["r-primary", "r-lifestyle"]) {
      const n = getNode(id)!;
      expect(n.kind === "recommendation" && n.lifestyle).toEqual(lipidLifestyleLine());
      if (n.kind === "recommendation") expect(n.lifestyle!.source).toMatch(/NG238/);
    }
  });
});
