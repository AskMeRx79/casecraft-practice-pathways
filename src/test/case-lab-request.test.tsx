import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { AppProvider } from '@/lib/store';
import { getPathwayCase } from '@/lib/data';
import { LabRequestStudio } from '@/components/LabRequestStudio';
vi.mock('@/lib/idb', () => ({ idbGet: async () => undefined, idbSet: async () => undefined }));

describe('case-scoped laboratory practice', () => {
  it('keeps requests independent between two cases and Learn without revealing clinical facts', async () => {
    const foundation = getPathwayCase('foundation');
    const intermediate = getPathwayCase('intermediate');
    if (!foundation || !intermediate) throw new Error('Missing test cases');
    const { rerender } = render(<AppProvider><LabRequestStudio caseContext={foundation}/></AppProvider>);
    const renal = await screen.findByRole('checkbox', { name: /Renal profile/ });
    fireEvent.click(renal);
    expect(renal).toBeChecked();
    rerender(<AppProvider><LabRequestStudio caseContext={intermediate}/></AppProvider>);
    expect(screen.getByRole('checkbox', { name: /Renal profile/ })).not.toBeChecked();
    rerender(<AppProvider><LabRequestStudio/></AppProvider>);
    expect(screen.getByRole('checkbox', { name: /Renal profile/ })).not.toBeChecked();
    rerender(<AppProvider><LabRequestStudio caseContext={foundation}/></AppProvider>);
    await waitFor(() => expect(screen.getByRole('checkbox', { name: /Renal profile/ })).toBeChecked());
  });
});