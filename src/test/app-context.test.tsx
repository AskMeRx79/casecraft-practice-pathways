import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { AppProvider, useApp } from '@/lib/store';
import { AppContext } from '@/lib/app-context';
import { useContext } from 'react';
vi.mock('@/lib/idb', () => ({ idbGet: async () => undefined, idbSet: async () => undefined }));

function Consumer() {
  const store = useApp();
  const context = useContext(AppContext);
  return <p>{store === context ? 'Shared learning context' : 'Split context'}</p>;
}
describe('shared learning provider', () => {
  it('uses the independent context for both provider and consumers', () => {
    render(<AppProvider><Consumer/></AppProvider>);
    expect(screen.getByText('Shared learning context')).toBeVisible();
  });
});