import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { fetchAuthSession, getCurrentUser, signIn, signOut } from 'aws-amplify/auth';
import PageHeader from '../components/PageHeader';
import { PROGRESS_STEPS } from '../data/progress';
import {
  filterHouseholds,
  householdsCsv,
  inviteLink,
  notificationsCsv,
  rsvpsCsv,
  summariseHouseholds,
  summariseTotals,
  type AdminHousehold,
  type AdminNotification,
  type AdminProgress,
  type AdminRsvp,
  type HouseholdFilter,
} from '../lib/admin';
import { client } from '../lib/amplifyClient';
import { parseGuestList } from '../lib/households';

type Data = {
  households: AdminHousehold[];
  rsvps: AdminRsvp[];
  progress: AdminProgress[];
  notifications: AdminNotification[];
};

async function listAll<T>(
  list: (options: { authMode: 'userPool'; nextToken?: string | null }) => Promise<{
    data: T[];
    nextToken?: string | null;
    errors?: { message: string }[];
  }>,
): Promise<T[]> {
  const items: T[] = [];
  let nextToken: string | null | undefined;
  do {
    const page = await list({ authMode: 'userPool', nextToken });
    if (page.errors?.length) throw new Error(page.errors[0].message);
    items.push(...page.data);
    nextToken = page.nextToken;
  } while (nextToken);
  return items;
}

async function fetchAll(): Promise<Data> {
  const [households, rsvps, progress, notifications] = await Promise.all([
    listAll((options) => client.models.Household.list(options)),
    listAll((options) => client.models.RSVP.list(options)),
    listAll((options) => client.models.Progress.list(options)),
    listAll((options) => client.models.NotificationSignup.list(options)),
  ]);
  return {
    households: households.map((h) => ({
      householdCode: h.householdCode,
      greetingName: h.greetingName,
      side: h.side ?? null,
      guests: parseGuestList(h.guests),
    })),
    rsvps: rsvps.map((r) => ({
      householdCode: r.householdCode,
      guestId: r.guestId,
      guestName: r.guestName,
      attending: r.attending,
      mealChoice: r.mealChoice,
      dietaryNotes: r.dietaryNotes ?? null,
    })),
    progress: progress.map((p) => ({
      householdCode: p.householdCode,
      step: p.step,
      completedAt: p.completedAt,
    })),
    notifications: notifications.map((n) => ({
      householdCode: n.householdCode,
      email: n.email ?? null,
      phone: n.phone ?? null,
      createdAt: n.createdAt,
    })),
  };
}

function download(filename: string, contents: string) {
  const url = URL.createObjectURL(new Blob([contents], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

function isAdmin(groups: unknown): boolean {
  return Array.isArray(groups) && groups.includes('admins');
}

export default function Admin() {
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [data, setData] = useState<Data | null>(null);
  const [loadError, setLoadError] = useState('');
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<HouseholdFilter>('all');
  const [resendStatus, setResendStatus] = useState('');

  const refreshSession = async () => {
    try {
      await getCurrentUser();
      const session = await fetchAuthSession();
      const groups = session.tokens?.accessToken.payload['cognito:groups'];
      if (!isAdmin(groups)) {
        await signOut();
        setLoginError('This account does not have admin access.');
        setSignedIn(false);
        return;
      }
      setSignedIn(true);
      setData(await fetchAll());
    } catch {
      setSignedIn(false);
    }
  };

  useEffect(() => {
    void refreshSession();
  }, []);

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setLoginError('');
    try {
      await signIn({ username: email.trim(), password });
      setPassword('');
      await refreshSession();
    } catch (err: unknown) {
      console.error('Admin sign-in failed:', err);
      setLoginError('Sign-in failed. Check your email and password.');
    }
  };

  const handleSignOut = async () => {
    await signOut();
    setData(null);
    setSignedIn(false);
  };

  const summaries = useMemo(
    () => (data ? summariseHouseholds(data.households, data.rsvps, data.progress) : []),
    [data],
  );

  const totals = useMemo(
    () => (data ? summariseTotals(data.households, data.rsvps) : null),
    [data],
  );

  const visibleSummaries = useMemo(
    () => filterHouseholds(summaries, query, filter),
    [summaries, query, filter],
  );

  const resendInvite = async (summary: (typeof summaries)[number]) => {
    const link = inviteLink(summary.householdCode, window.location.origin);
    const email = data?.notifications.find(
      (notification) => notification.householdCode === summary.householdCode && notification.email,
    )?.email;

    if (email) {
      const subject = encodeURIComponent('Your Rosie & Joe wedding invitation');
      const body = encodeURIComponent(
        `Hi ${summary.greetingName},\n\nHere is your invitation link:\n${link}\n\nWe can't wait to celebrate with you!\nRosie & Joe`,
      );
      window.location.href = `mailto:${email}?subject=${subject}&body=${body}`;
    } else {
      try {
        await navigator.clipboard.writeText(link);
      } catch {
        window.prompt('Invite link', link);
      }
    }

    setResendStatus(summary.householdCode);
    window.setTimeout(() => setResendStatus(''), 2500);
  };

  if (signedIn === null) return null;

  if (!signedIn) {
    return (
      <div className="card rsvp-card">
        <PageHeader title="Admin" />
        <form onSubmit={handleLogin} className="form-stack">
          {loginError && <div className="form-error">{loginError}</div>}
          <div className="form-field">
            <label htmlFor="admin-email" className="form-label">
              Email
            </label>
            <input
              id="admin-email"
              type="email"
              autoComplete="username"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="form-input"
            />
          </div>
          <div className="form-field">
            <label htmlFor="admin-password" className="form-label">
              Password
            </label>
            <input
              id="admin-password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="form-input"
            />
          </div>
          <button type="submit" className="btn btn-primary">
            Sign in
          </button>
        </form>
      </div>
    );
  }

  const exportHouseholds = () => {
    if (!data) return;
    download('households.csv', householdsCsv(summaries));
  };

  const exportRsvps = () => {
    if (!data) return;
    download('rsvps.csv', rsvpsCsv(data.households, data.rsvps));
  };

  const exportNotifications = () => {
    if (!data) return;
    download('notifications.csv', notificationsCsv(data.notifications));
  };

  const refresh = async () => {
    setLoadError('');
    try {
      setData(await fetchAll());
    } catch (err: unknown) {
      console.error('Error loading admin data:', err);
      setLoadError('Could not load data. Please try again.');
    }
  };

  return (
    <div className="card rsvp-card admin-card">
      <PageHeader title="Admin" />
      {loadError && <div className="form-error">{loadError}</div>}

      <div className="admin-actions">
        <button type="button" className="btn btn-outline" onClick={refresh}>
          Refresh
        </button>
        <button type="button" className="btn btn-outline" onClick={exportHouseholds}>
          Export households CSV
        </button>
        <button type="button" className="btn btn-outline" onClick={exportRsvps}>
          Export RSVPs CSV
        </button>
        <button type="button" className="btn btn-outline" onClick={exportNotifications}>
          Export notifications CSV
        </button>
        <button type="button" className="btn btn-outline" onClick={handleSignOut}>
          Sign out
        </button>
      </div>

      {totals && (
        <div className="admin-stats">
          <div className="admin-stat">
            <span className="admin-stat-value">{totals.households}</span>
            <span className="admin-stat-label">Households</span>
          </div>
          <div className="admin-stat">
            <span className="admin-stat-value">
              {totals.attending}/{totals.guests}
            </span>
            <span className="admin-stat-label">Attending</span>
          </div>
          <div className="admin-stat">
            <span className="admin-stat-value">{totals.declined}</span>
            <span className="admin-stat-label">Declined</span>
          </div>
          <div className="admin-stat">
            <span className="admin-stat-value">{totals.awaiting}</span>
            <span className="admin-stat-label">Awaiting RSVP</span>
          </div>
          <div className="admin-stat">
            <span className="admin-stat-value">{totals.plusOnes}</span>
            <span className="admin-stat-label">Plus-ones</span>
          </div>
          <div className="admin-stat">
            <span className="admin-stat-value">{totals.dietary}</span>
            <span className="admin-stat-label">Dietary notes</span>
          </div>
        </div>
      )}

      {totals && totals.meals.length > 0 && (
        <p className="admin-meals">
          <strong>Meals:</strong>{' '}
          {totals.meals.map((meal) => `${meal.mealChoice} × ${meal.count}`).join(' · ')}
        </p>
      )}

      <h2 className="page-title">Households ({visibleSummaries.length})</h2>

      <div className="admin-filter-bar">
        <input
          type="search"
          className="form-input"
          placeholder="Search name, code or guest"
          aria-label="Search households"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <select
          className="form-input"
          aria-label="Filter households"
          value={filter}
          onChange={(e) => setFilter(e.target.value as HouseholdFilter)}
        >
          <option value="all">All households</option>
          <option value="responded">Responded</option>
          <option value="awaiting">Awaiting RSVP</option>
          <option value="rosie">Rosie&apos;s side</option>
          <option value="joe">Joe&apos;s side</option>
          <option value="both">Both</option>
        </select>
      </div>

      {resendStatus && (
        <p className="admin-notice" role="status">
          Invite ready for {summaries.find((s) => s.householdCode === resendStatus)?.greetingName}.
        </p>
      )}

      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Greeting</th>
              <th>Side</th>
              <th>Guests</th>
              <th>RSVPs</th>
              {PROGRESS_STEPS.map((step) => (
                <th key={step.key}>{step.label}</th>
              ))}
              <th>Progress</th>
              <th>Invite</th>
            </tr>
          </thead>
          <tbody>
            {visibleSummaries.map((summary) => (
              <tr key={summary.householdCode}>
                <td>{summary.greetingName}</td>
                <td>{summary.side ?? ''}</td>
                <td>{summary.guestNames.join(', ')}</td>
                <td>{summary.rsvpCount}</td>
                {PROGRESS_STEPS.map((step) => (
                  <td key={step.key}>{summary.completed[step.key] ? 'Yes' : 'No'}</td>
                ))}
                <td>
                  {summary.completedCount}/{summary.totalSteps}
                </td>
                <td>
                  <button
                    type="button"
                    className="btn btn-outline admin-resend"
                    onClick={() => void resendInvite(summary)}
                    title="Email the invite if we have an email, otherwise copy the link"
                  >
                    {resendStatus === summary.householdCode ? 'Ready' : 'Resend invite'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {visibleSummaries.length === 0 && (
          <p className="admin-empty">No households match your search.</p>
        )}
      </div>
    </div>
  );
}
