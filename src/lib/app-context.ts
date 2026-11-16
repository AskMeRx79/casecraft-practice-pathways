import { createContext } from 'react';
import type { AppState } from './store';

export interface AppContextValue {
  state: AppState; ready: boolean; online: boolean; syncing: boolean;
  update: (fn: (s: AppState) => AppState, event?: { type: string; detail: string }) => void;
  reset: () => void;
}

// Keep context identity independent of the provider's Fast Refresh module.
// Type-only store imports disappear at runtime, avoiding a circular dependency.
export const AppContext = createContext<AppContextValue | null>(null);