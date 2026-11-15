const recoveryKey = "flexylen-module-recovery";

// Runs before the app's module entry, so recovery also works when React itself
// cannot start. No imports, stored learning reads or cache deletion are needed.
export const moduleRecoveryScript = `(() => {
  const recover = (error) => {
    const message = typeof error === 'string' ? error : error?.message || '';
    if (!/Importing a module script failed|Failed to fetch dynamically imported module|error loading dynamically imported module|Loading chunk .+ failed/i.test(message) || !navigator.onLine) return false;
    try {
      if (sessionStorage.getItem('flexylen-module-recovery')) return false;
      sessionStorage.setItem('flexylen-module-recovery', 'attempted');
    } catch { return false; }
    location.reload();
    return true;
  };
  window.addEventListener('vite:preloadError', event => {
    if (recover(event.payload)) event.preventDefault();
  });
  window.addEventListener('unhandledrejection', event => {
    if (recover(event.reason)) event.preventDefault();
  });
  window.addEventListener('error', event => {
    if (recover(event.error || event.message)) event.preventDefault();
  });
})();`;

export function isModuleLoadError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : typeof error === "string" ? error : "";
  return /Importing a module script failed|Failed to fetch dynamically imported module|error loading dynamically imported module|Loading chunk .+ failed/i.test(message);
}

// Reload the document, not the router: rejected dynamic imports remain cached
// in the current document's module map. Never touch learning data or pack caches.
export function recoverModuleLoad(error: unknown, browser: {
  online: boolean;
  storage: Pick<Storage, "getItem" | "setItem">;
  reload: () => void;
}): boolean {
  if (!browser.online || !isModuleLoadError(error)) return false;
  try {
    if (browser.storage.getItem(recoveryKey)) return false;
    browser.storage.setItem(recoveryKey, "attempted");
  } catch {
    return false;
  }
  browser.reload();
  return true;
}

export function recoverBrowserModuleLoad(error: unknown): boolean {
  try {
    return recoverModuleLoad(error, {
      online: navigator.onLine,
      storage: sessionStorage,
      reload: () => window.location.reload(),
    });
  } catch {
    return false;
  }
}