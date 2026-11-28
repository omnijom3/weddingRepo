import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import RequireInvite from './RequireInvite';

function renderProtected() {
  return render(
    <MemoryRouter initialEntries={['/']}>
      <Routes>
        <Route element={<RequireInvite />}>
          <Route path="/" element={<div>protected-content</div>} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );
}

describe('RequireInvite', () => {
  beforeEach(() => {
    sessionStorage.clear();
  });

  it('shows the access gate when no invite code is remembered', () => {
    renderProtected();
    expect(screen.getByLabelText(/invite code/i)).toBeInTheDocument();
    expect(screen.queryByText('protected-content')).not.toBeInTheDocument();
  });

  it('renders the protected content when an invite code is remembered', () => {
    sessionStorage.setItem('household-code', 'abc123');
    renderProtected();
    expect(screen.getByText('protected-content')).toBeInTheDocument();
    expect(screen.queryByLabelText(/invite code/i)).not.toBeInTheDocument();
  });
});
