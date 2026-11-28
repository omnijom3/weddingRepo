import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { rememberedHouseholdCode } from '../lib/households';
import AccessGate from './AccessGate';

const { householdGet } = vi.hoisted(() => ({
  householdGet: vi.fn(),
}));

vi.mock('../lib/amplifyClient', () => ({
  client: {
    models: {
      Household: { get: householdGet },
    },
  },
}));

const household = {
  householdCode: 'abc123',
  greetingName: 'The Doe Family',
  side: 'both',
  guests: [{ id: 'g1', name: 'Jane Doe' }],
};

function renderGate() {
  return render(
    <MemoryRouter initialEntries={['/']}>
      <Routes>
        <Route path="/" element={<AccessGate />} />
        <Route path="/i/:code" element={<div>invite-page</div>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('AccessGate', () => {
  beforeEach(() => {
    sessionStorage.clear();
    householdGet.mockReset().mockResolvedValue({ data: household, errors: undefined });
  });

  it('looks up the code and navigates to the invitation', async () => {
    const user = userEvent.setup();
    renderGate();

    await user.type(screen.getByLabelText(/invite code/i), 'abc123');
    await user.click(screen.getByRole('button', { name: /continue/i }));

    await waitFor(() => expect(householdGet).toHaveBeenCalledWith({ householdCode: 'abc123' }));
    expect(rememberedHouseholdCode()).toBe('abc123');
    expect(await screen.findByText('invite-page')).toBeInTheDocument();
  });

  it('shows an error for an unrecognised code', async () => {
    householdGet.mockResolvedValue({ data: null, errors: undefined });
    const user = userEvent.setup();
    renderGate();

    await user.type(screen.getByLabelText(/invite code/i), 'nope');
    await user.click(screen.getByRole('button', { name: /continue/i }));

    expect(await screen.findByText(/could not find that invite code/i)).toBeInTheDocument();
  });

  it('links to the admin sign in', () => {
    renderGate();
    expect(screen.getByRole('link', { name: /admin sign in/i })).toHaveAttribute('href', '/admin');
  });
});
