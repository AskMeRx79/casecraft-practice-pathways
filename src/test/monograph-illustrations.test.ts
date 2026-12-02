import { afterEach, describe, expect, it, vi } from "vitest";
import { drugMonographs } from "@/lib/data";
import { monographIllustrations, monographIllustrationAssets } from "@/lib/monograph-illustrations";
import { saveOfflinePack } from "@/lib/offline";

afterEach(() => vi.unstubAllGlobals());

describe("Mechanism illustration coverage", () => {
 it("maps every one of the six monographs to a unique bundled JPEG", () => {
  // Lercanidipine is text-only for now: no mechanism picture has been made for it
  const illustrated = drugMonographs.filter(d => d.id !== "lercanidipine");
  expect(illustrated).toHaveLength(6);
  const sources = illustrated.map(drug => {
   const visual = monographIllustrations[drug.id];
   expect(visual).toBeDefined();
   expect(visual.src).toMatch(/\.jpg(?:\?.*)?$/);
   expect(visual.alt.length).toBeGreaterThan(40);
   expect(visual.target.length).toBeGreaterThan(10);
   return visual.src;
  });
  expect(new Set(sources).size).toBe(6);
 });

 it.each(["drug-amlodipine", "foundation", "pack-htn"])("caches all six illustrations in %s", async id => {
  const addAll = vi.fn().mockResolvedValue(undefined);
  const put = vi.fn().mockResolvedValue(undefined);
  vi.stubGlobal("caches", { open: vi.fn().mockResolvedValue({ addAll, put }) });
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true, clone() { return this; } }));
  vi.stubGlobal("Request", class { constructor(public url: string) {} });
  vi.stubGlobal("Response", class { constructor(public body: string) {} });
  await saveOfflinePack(id);
  expect(addAll).toHaveBeenCalledWith(expect.arrayContaining(monographIllustrationAssets));
  const payload = JSON.parse(put.mock.calls.at(-1)?.[1].body);
  expect(Object.keys(payload.illustrations)).toHaveLength(6);
 });
});