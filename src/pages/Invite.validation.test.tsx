import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { householdGet, progressGet, progressCreate } = vi.hoisted(() => ({
  householdGet: vi.fn(),
  progressGet: vi.fn(),
  progressCreate: vi.fn(),
}));

vi.mock('../lib/amplifyClient', () => ({
  client: {
    models: {
      Household: { get: householdGet },
      RSVP: { get: vi.fn(), create: vi.fn(), update: vi.fn() },
      Progress: { get: progressGet, create: progressCreate },
    },
  },
}));

vi.mock('../lib/featureFlags', () => ({ RSVP_ENABLED: false, VALIDATION_MODE: true }));

import Invite from './Invite';

const household = {
  householdCode: 'abc123',
  greetingName: 'The Doe Family',
  side: 'both',
  guests: [{ id: 'g1', name: 'Jane Doe' }],
};

function renderInvite(code = 'abc123') {
  return render(
    <MemoryRouter initialEntries={[`/i/${code}`]}>
      <Routes>
        <Route path="/i/:code" element={<Invite />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('Invite validation mode', () => {
  beforeEach(() => {
    sessionStorage.clear();
    householdGet.mockReset().mockResolvedValue({ data: household, errors: undefined });
    progressGet.mockReset().mockResolvedValue({ data: null, errors: undefined });
    progressCreate.mockReset().mockResolvedValue({ data: {}, errors: undefined });
  });

  it('shows the household code and greeting without starting the intro', async () => {
    renderInvite();

    expect(await screen.findByText(/Validation mode/)).toBeInTheDocument();
    expect(screen.getByText(/abc123/)).toBeInTheDocument();
    expect(screen.getByText(/The Doe Family/)).toBeInTheDocument();

    await waitFor(() =>
      expect(screen.queryByRole('button', { name: /skip intro/i })).not.toBeInTheDocument(),
    );

    expect(sessionStorage.getItem('household-code')).toBeNull();
    expect(progressGet).not.toHaveBeenCalled();
    expect(progressCreate).not.toHaveBeenCalled();
  });

  it('shows the intro and keeps the demo session for the full flow', async () => {
    renderInvite('demo');

    expect(await screen.findByText(/Demo mode/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /skip intro/i })).toBeInTheDocument();
    expect(sessionStorage.getItem('household-code')).toBe('demo');
  });
});
