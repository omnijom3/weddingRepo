import { PROGRESS_STEPS, type ProgressStep } from '../data/progress';
import type { Side } from './households';

export type AdminHousehold = {
  householdCode: string;
  greetingName: string;
  side: Side | null;
  guests: { id: string; name: string }[];
};

export type AdminRsvp = {
  householdCode: string;
  guestId: string;
  guestName: string;
  attending: boolean;
  mealChoice: string;
  dietaryNotes: string | null;
};

export type AdminProgress = {
  householdCode: string;
  step: string;
  completedAt: string;
};

export type HouseholdSummary = {
  householdCode: string;
  greetingName: string;
  side: Side | null;
  guestNames: string[];
  completed: Record<ProgressStep, boolean>;
  completedCount: number;
  totalSteps: number;
  rsvpCount: number;
};

const STEP_KEYS = PROGRESS_STEPS.map((step) => step.key);

export type AdminTotals = {
  households: number;
  guests: number;
  responded: number;
  attending: number;
  declined: number;
  awaiting: number;
  householdsResponded: number;
  plusOnes: number;
  dietary: number;
  meals: { mealChoice: string; count: number }[];
};

export function summariseTotals(households: AdminHousehold[], rsvps: AdminRsvp[]): AdminTotals {
  const guests = households.flatMap((household) => household.guests);
  const attending = rsvps.filter((rsvp) => rsvp.attending);
  const declined = rsvps.filter((rsvp) => !rsvp.attending);

  const mealCounts = new Map<string, number>();
  for (const rsvp of attending) {
    if (rsvp.mealChoice === 'N/A') continue;
    mealCounts.set(rsvp.mealChoice, (mealCounts.get(rsvp.mealChoice) ?? 0) + 1);
  }

  const dietary = attending.filter((rsvp) => {
    const notes = rsvp.dietaryNotes?.trim().toLowerCase();
    return Boolean(notes && notes !== 'none');
  }).length;

  return {
    households: households.length,
    guests: guests.length,
    responded: rsvps.length,
    attending: attending.length,
    declined: declined.length,
    awaiting: Math.max(guests.length - rsvps.length, 0),
    householdsResponded: new Set(rsvps.map((rsvp) => rsvp.householdCode)).size,
    plusOnes: guests.filter((guest) => guest.id.endsWith('-plus-one')).length,
    dietary,
    meals: [...mealCounts.entries()]
      .map(([mealChoice, count]) => ({ mealChoice, count }))
      .sort((a, b) => b.count - a.count || a.mealChoice.localeCompare(b.mealChoice)),
  };
}

export type HouseholdFilter = 'all' | 'responded' | 'awaiting' | Side;

export function filterHouseholds(
  summaries: HouseholdSummary[],
  query: string,
  filter: HouseholdFilter,
): HouseholdSummary[] {
  const needle = query.trim().toLowerCase();

  return summaries.filter((summary) => {
    if (filter === 'responded' && summary.rsvpCount === 0) return false;
    if (filter === 'awaiting' && summary.rsvpCount > 0) return false;
    if (filter !== 'all' && filter !== 'responded' && filter !== 'awaiting') {
      if (summary.side !== filter) return false;
    }
    if (!needle) return true;

    return (
      summary.greetingName.toLowerCase().includes(needle) ||
      summary.householdCode.toLowerCase().includes(needle) ||
      summary.guestNames.some((name) => name.toLowerCase().includes(needle))
    );
  });
}

export function inviteLink(householdCode: string, origin: string): string {
  return `${origin.replace(/\/$/, '')}/i/${encodeURIComponent(householdCode)}`;
}

export function summariseHouseholds(
  households: AdminHousehold[],
  rsvps: AdminRsvp[],
  progress: AdminProgress[],
): HouseholdSummary[] {
  const done = new Map<string, Set<string>>();
  for (const entry of progress) {
    const steps = done.get(entry.householdCode) ?? new Set<string>();
    steps.add(entry.step);
    done.set(entry.householdCode, steps);
  }

  const responded = new Map<string, number>();
  for (const rsvp of rsvps) {
    responded.set(rsvp.householdCode, (responded.get(rsvp.householdCode) ?? 0) + 1);
  }

  return households
    .map((household) => {
      const steps = done.get(household.householdCode) ?? new Set<string>();
      const completed = Object.fromEntries(STEP_KEYS.map((key) => [key, steps.has(key)])) as Record<
        ProgressStep,
        boolean
      >;
      return {
        householdCode: household.householdCode,
        greetingName: household.greetingName,
        side: household.side,
        guestNames: household.guests.map((guest) => guest.name),
        completed,
        completedCount: STEP_KEYS.filter((key) => completed[key]).length,
        totalSteps: STEP_KEYS.length,
        rsvpCount: responded.get(household.householdCode) ?? 0,
      };
    })
    .sort((a, b) => a.greetingName.localeCompare(b.greetingName));
}

function escapeCell(value: string): string {
  const safe = /^[=+\-@]/.test(value) ? `'${value}` : value;
  return /[",\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

export function toCsv(headers: string[], rows: string[][]): string {
  return [headers, ...rows].map((row) => row.map(escapeCell).join(',')).join('\r\n') + '\r\n';
}

export function householdsCsv(summaries: HouseholdSummary[]): string {
  const headers = [
    'household_code',
    'greeting_name',
    'side',
    'guests',
    'rsvps_received',
    ...PROGRESS_STEPS.map((step) => step.label),
    'steps_completed',
  ];
  const rows = summaries.map((summary) => [
    summary.householdCode,
    summary.greetingName,
    summary.side ?? '',
    summary.guestNames.join('; '),
    String(summary.rsvpCount),
    ...STEP_KEYS.map((key) => (summary.completed[key] ? 'Yes' : 'No')),
    `${summary.completedCount}/${summary.totalSteps}`,
  ]);
  return toCsv(headers, rows);
}

export type AdminNotification = {
  householdCode: string;
  email: string | null;
  phone: string | null;
  createdAt: string;
};

export function notificationsCsv(notifications: AdminNotification[]): string {
  const headers = ['household_code', 'email', 'phone', 'created_at'];
  const rows = notifications.map((n) => [
    n.householdCode,
    n.email ?? '',
    n.phone ?? '',
    n.createdAt,
  ]);
  return toCsv(headers, rows);
}

export function rsvpsCsv(households: AdminHousehold[], rsvps: AdminRsvp[]): string {
  const headers = [
    'household_code',
    'greeting_name',
    'side',
    'guest_id',
    'guest_name',
    'response',
    'meal',
    'dietary_notes',
  ];
  const byGuest = new Map(rsvps.map((rsvp) => [`${rsvp.householdCode}|${rsvp.guestId}`, rsvp]));

  const rows = households.flatMap((household) =>
    household.guests.map((guest) => {
      const rsvp = byGuest.get(`${household.householdCode}|${guest.id}`);
      return [
        household.householdCode,
        household.greetingName,
        household.side ?? '',
        guest.id,
        guest.name,
        rsvp ? (rsvp.attending ? 'Attending' : 'Declined') : 'No response',
        rsvp?.attending ? rsvp.mealChoice : '',
        rsvp?.attending ? (rsvp.dietaryNotes ?? '') : '',
      ];
    }),
  );
  return toCsv(headers, rows);
}
