import { QueryClient } from "@tanstack/react-query";
import { createMemoryHistory, createRouter, rootRouteId } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import { routeTree } from "@/routeTree.gen";

// Match routes without running loaders or rendering: loaders may need a server or
// network the test run lacks, and jsdom never loads the stylesheets React waits on.
describe("App routing", () => {
  it("matches a page for / instead of falling back to not found", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    const matches = router.matchRoutes("/");

    expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
  });

  it("redirects the old /academy case list to the hypertension list", async () => {
    const router = createRouter({ routeTree, history: createMemoryHistory({ initialEntries: ["/academy"] }), context: { queryClient: new QueryClient() } });

    await router.load();

    expect(router.state.location.pathname).toBe("/practicelab/hypertension");
  });

  it.each([
    ["/practicelab", "/practicelab/"],
    ["/practicelab/cardiovascular", "/practicelab/$specialtyId"],
    ["/practicelab/hypertension", "/practicelab/hypertension/"],
    ["/practicelab/hypertension/", "/practicelab/hypertension/"],
    ["/practicelab/lipids", "/practicelab/lipids/"],
    ["/practicelab/lipids/lipids-cholesterol-high", "/practicelab/lipids/$caseId"],
  ])("matches %s to %s (topic lists take precedence over the specialty segment)", (path, routeId) => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    expect(router.matchRoutes(path).at(-1)?.routeId).toBe(routeId);
  });

  it("keeps individual case routes under /practicelab/hypertension", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    expect(router.matchRoutes("/practicelab/hypertension/foundation").at(-1)?.routeId).toBe("/practicelab/hypertension/$caseId");
  });
});
