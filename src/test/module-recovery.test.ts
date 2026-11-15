import { describe, expect, it, vi } from "vitest";
import { isModuleLoadError, recoverModuleLoad } from "@/lib/module-recovery";

describe("failed module recovery", () => {
  it.each([
    "Importing a module script failed.",
    "Failed to fetch dynamically imported module: /assets/learn-old.js",
    "error loading dynamically imported module",
    "Loading chunk 4 failed",
  ])("recognises browser script failures: %s", message => {
    expect(isModuleLoadError(new TypeError(message))).toBe(true);
  });

  it("reloads once, not repeatedly, when an online module fails", () => {
    const values = new Map<string, string>();
    const browser = { online: true, storage: {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => { values.set(key, value); },
    }, reload: vi.fn() };
    expect(recoverModuleLoad(new TypeError("Importing a module script failed."), browser)).toBe(true);
    expect(recoverModuleLoad(new TypeError("Importing a module script failed."), browser)).toBe(false);
    expect(browser.reload).toHaveBeenCalledTimes(1);
  });

  it("does not reload offline or for unrelated errors", () => {
    const browser = { online: false, storage: { getItem: vi.fn(), setItem: vi.fn() }, reload: vi.fn() };
    expect(recoverModuleLoad(new TypeError("Importing a module script failed."), browser)).toBe(false);
    expect(recoverModuleLoad(new Error("Invalid prescription"), { ...browser, online: true })).toBe(false);
    expect(browser.reload).not.toHaveBeenCalled();
    expect(browser.storage.setItem).not.toHaveBeenCalled();
  });

  it("keeps the error screen available when session storage is blocked", () => {
    const browser = { online: true, storage: {
      getItem: () => { throw new Error("Storage unavailable"); }, setItem: vi.fn(),
    }, reload: vi.fn() };
    expect(recoverModuleLoad("Importing a module script failed.", browser)).toBe(false);
    expect(browser.reload).not.toHaveBeenCalled();
  });
});