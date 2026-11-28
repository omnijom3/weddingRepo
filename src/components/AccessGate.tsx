import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import PageHeader from './PageHeader';
import { findHousehold, rememberHouseholdCode } from '../lib/households';

export default function AccessGate() {
  const navigate = useNavigate();
  const [codeInput, setCodeInput] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    const code = codeInput.trim().toLowerCase();
    if (!code) {
      setError('Please enter the invite code from your invitation.');
      return;
    }

    setIsSubmitting(true);
    try {
      const found = await findHousehold(code);
      if (!found) {
        setError('We could not find that invite code. Please check it and try again.');
        return;
      }
      rememberHouseholdCode(found.householdCode);
      navigate(`/i/${found.householdCode}`);
    } catch (err: unknown) {
      console.error('Error looking up invite code:', err);
      setError('Something went wrong. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="card rsvp-card">
      <PageHeader title="Rosie & Joe" subtitle="Please enter your invitation code to continue" />
      <form onSubmit={handleSubmit} className="form-stack">
        {error && <div className="form-error">{error}</div>}
        <div className="form-field">
          <label htmlFor="gate-invite-code" className="form-label">
            Invite code *
          </label>
          <input
            id="gate-invite-code"
            type="text"
            required
            autoComplete="off"
            value={codeInput}
            onChange={(e) => setCodeInput(e.target.value)}
            className="form-input"
          />
        </div>
        <button type="submit" disabled={isSubmitting} className="btn btn-primary">
          {isSubmitting ? 'Checking...' : 'Continue'}
        </button>
      </form>
      <p className="rsvp-deadline" style={{ marginTop: '16px' }}>
        Invited guests can find their code on their invitation.{' '}
        <Link to="/admin" className="site-link">
          Admin sign in
        </Link>
      </p>
    </div>
  );
}
