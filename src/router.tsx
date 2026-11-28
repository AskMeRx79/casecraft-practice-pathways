import { QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";
import { BASE_URL } from "./lib/base-path";

export const getRouter = () => {
  // One client per router instance keeps cached data scoped to this app instance.
  const queryClient = new QueryClient();

  const router = createRouter({
    routeTree,
    // Matches Vite `base` (BASE_PATH) so the app works from a sub-path such as GitHub Pages.
    basepath: BASE_URL,
    context: { queryClient },
    scrollRestoration: true,
    // Lets Query own freshness; set caching defaults on the QueryClient, not the router.
    defaultPreloadStaleTime: 0,
  });

  return router;
};
