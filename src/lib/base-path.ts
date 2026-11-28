// The app can be served from a sub-path (e.g. GitHub Pages project sites).
// Vite exposes the configured `base` (BASE_PATH at build time) as BASE_URL,
// always with a trailing slash. Use withBase() for files served from public/.
export const BASE_URL: string = import.meta.env.BASE_URL || "/";

export function withBase(path: string): string {
  return `${BASE_URL}${path.replace(/^\/+/, "")}`;
}
