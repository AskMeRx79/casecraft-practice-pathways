import { describe, expect, it } from "vitest";
import { bundledPhoto, clinicalTechniques } from "@/lib/clinical-techniques";

const dir = "../assets/clinical-photos/";

describe("bundled clinical photos", () => {
  it("prefers a compressed .webp copy over the original file name", () => {
    const photos = { [`${dir}scene.webp`]: "/a/scene.webp", [`${dir}scene.png`]: "/a/scene.png" };
    expect(bundledPhoto({ original_filename: "scene.png" }, photos)).toBe("/a/scene.webp");
  });

  it("falls back to the original file name when there is no .webp copy", () => {
    expect(bundledPhoto({ original_filename: "fundus.jpg" }, { [`${dir}fundus.jpg`]: "/a/fundus.jpg" })).toBe("/a/fundus.jpg");
  });

  it("uses real photos for all seven examination scenes now that they are bundled", () => {
    for (const id of ["seated", "pulse", "cuff", "home", "postural", "oedema", "retina"]) {
      const t = clinicalTechniques.find((x) => x.id === id);
      expect(t?.image, id).toMatch(/\.(webp|png|jpe?g)/);
    }
  });
});
