import { useEffect, useState } from 'react';
import { client } from './amplifyClient';
import type { ProgressStep } from '../data/progress';
import { RSVP_ENABLED, VALIDATION_MODE } from './featureFlags';

export type Side = 'rosie' | 'joe' | 'both';

export type Guest = { id: string; name: string };

function isGuest(value: unknown): value is Guest {
  return (
    typeof value === 'object' &&
    value !== null &&
    typeof (value as { id?: unknown }).id === 'string' &&
    typeof (value as { name?: unknown }).name === 'string'
  );
}

export function parseGuestList(value: unknown): Guest[] {
  if (!Array.isArray(value)) return [];

  const guests: Guest[] = [];
  for (const entry of value) {
    if (typeof entry === 'string') {
      try {
        const parsed: unknown = JSON.parse(entry);
        if (isGuest(parsed)) guests.push(parsed);
      } catch {
        continue;
      }
    } else if (isGuest(entry)) {
      guests.push(entry);
    }
  }
  return guests;
}

export function serializeGuestList(guests: Guest[]): string[] {
  return guests.map((guest) => JSON.stringify(guest));
}

export type Household = {
  householdCode: string;
  greetingName: string;
  side: Side | null;
  guests: Guest[];
  plusOneAllowed: boolean;
};

export type RsvpAnswer = {
  guestId: string;
  guestName: string;
  attending: boolean;
  mealChoice: string;
  dietaryNotes: string;
};

export const DEMO_HOUSEHOLD_CODE = 'demo';
const DEMO_RSVPS_KEY = 'demo-rsvps';
const REMEMBERED_CODE_KEY = 'household-code';
const INVITE_CODE_CHANGED_EVENT = 'invite-code-changed';
const RSVP_COOLDOWN_MS = 10_000;
const VALIDATION_ERROR = 'Validation mode is on; nothing is saved.';

let inMemoryHouseholdCode: string | null = null;

function rsvpCooldownKey(householdCode: string): string {
  return `rsvp-saved-at:${householdCode}`;
}

function isDemoHousehold(householdCode: string): boolean {
  return householdCode === DEMO_HOUSEHOLD_CODE;
}

function isValidationLocked(householdCode: string): boolean {
  return VALIDATION_MODE && !isDemoHousehold(householdCode);
}

export function rememberHouseholdCode(code: string): void {
  if (VALIDATION_MODE && !isDemoHousehold(code)) {
    inMemoryHouseholdCode = code;
    sessionStorage.removeItem(REMEMBERED_CODE_KEY);
  } else {
    inMemoryHouseholdCode = null;
    sessionStorage.setItem(REMEMBERED_CODE_KEY, code);
  }
  window.dispatchEvent(new Event(INVITE_CODE_CHANGED_EVENT));
}

export function rememberedHouseholdCode(): string | null {
  if (!VALIDATION_MODE) return sessionStorage.getItem(REMEMBERED_CODE_KEY);
  return inMemoryHouseholdCode ?? sessionStorage.getItem(REMEMBERED_CODE_KEY);
}

export function useRememberedHouseholdCode(): string | null {
  const [code, setCode] = useState<string | null>(() => rememberedHouseholdCode());

  useEffect(() => {
    const update = () => setCode(rememberedHouseholdCode());
    window.addEventListener(INVITE_CODE_CHANGED_EVENT, update);
    return () => window.removeEventListener(INVITE_CODE_CHANGED_EVENT, update);
  }, []);

  return code;
}

export async function findHousehold(code: string): Promise<Household | null> {
  if (import.meta.env.DEV && code === DEMO_HOUSEHOLD_CODE) {
    const { demoHousehold } = await import('../data/demoHousehold');
    return demoHousehold;
  }

  const { data, errors } = await client.models.Household.get({ householdCode: code });
  if (errors?.length) throw new Error(errors[0].message);
  if (!data) return null;

  return {
    householdCode: data.householdCode,
    greetingName: data.greetingName,
    side: data.side ?? null,
    guests: parseGuestList(data.guests),
    plusOneAllowed: data.plusOneAllowed ?? false,
  };
}

export async function saveRsvps(
  householdCode: string,
  side: Side,
  answers: RsvpAnswer[],
): Promise<void> {
  if (isValidationLocked(householdCode)) {
    throw new Error(VALIDATION_ERROR);
  }

  if (import.meta.env.PROD && !RSVP_ENABLED) {
    throw new Error('RSVP is currently closed.');
  }

  const now = Date.now();
  const lastSaved = Number(sessionStorage.getItem(rsvpCooldownKey(householdCode)) ?? 0);
  if (now - lastSaved < RSVP_COOLDOWN_MS) {
    throw new Error('Please wait a few seconds before submitting again.');
  }

  if (import.meta.env.DEV && householdCode === DEMO_HOUSEHOLD_CODE) {
    const stored = JSON.parse(localStorage.getItem(DEMO_RSVPS_KEY) ?? '{}') as Record<
      string,
      RsvpAnswer & { side: Side }
    >;
    for (const answer of answers) {
      stored[answer.guestId] = { ...answer, side };
    }
    localStorage.setItem(DEMO_RSVPS_KEY, JSON.stringify(stored));
    sessionStorage.setItem(rsvpCooldownKey(householdCode), String(now));
    return;
  }

  for (const answer of answers) {
    const key = { householdCode, guestId: answer.guestId };
    const existing = await client.models.RSVP.get(key);
    if (existing.errors?.length) throw new Error(existing.errors[0].message);

    const input = { ...key, ...answer, side };
    const result = existing.data
      ? await client.models.RSVP.update(input)
      : await client.models.RSVP.create(input);
    if (result.errors?.length) throw new Error(result.errors[0].message);
  }
  sessionStorage.setItem(rsvpCooldownKey(householdCode), String(now));
}

export async function addPlusOneToHousehold(
  householdCode: string,
  guests: Guest[],
  plusOneName: string,
): Promise<Guest[]> {
  if (isValidationLocked(householdCode)) {
    throw new Error(VALIDATION_ERROR);
  }

  const plusOne = { id: `${householdCode}-plus-one`, name: plusOneName };
  const updated = [...guests.filter((guest) => guest.id !== plusOne.id), plusOne];
  if (import.meta.env.DEV && householdCode === DEMO_HOUSEHOLD_CODE) return updated;

  const result = await client.models.Household.update({
    householdCode,
    guests: serializeGuestList(updated),
  });
  if (result.errors?.length) throw new Error(result.errors[0].message);
  return updated;
}

export type NotificationSignup = { householdCode: string; email?: string; phone?: string };

function notificationSignupKey(signup: NotificationSignup): string {
  const email = signup.email?.trim().toLowerCase();
  if (email) return `email:${email}`;

  const phone = signup.phone?.trim() ?? '';
  const random =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  return `phone:${phone}:${random}`;
}

export async function saveNotificationSignup(signup: NotificationSignup): Promise<void> {
  if (isValidationLocked(signup.householdCode)) {
    throw new Error(VALIDATION_ERROR);
  }

  if (import.meta.env.DEV && signup.householdCode === DEMO_HOUSEHOLD_CODE) return;

  const signupKey = notificationSignupKey(signup);
  const existing = await client.models.NotificationSignup.get({ signupKey });
  if (existing.errors?.length) throw new Error(existing.errors[0].message);
  if (existing.data) return;

  const result = await client.models.NotificationSignup.create({
    signupKey,
    householdCode: signup.householdCode,
    email: signup.email,
    phone: signup.phone,
    createdAt: new Date().toISOString(),
  });
  if (result.errors?.length) throw new Error(result.errors[0].message);
}

export async function recordProgress(householdCode: string, step: ProgressStep): Promise<void> {
  if (isValidationLocked(householdCode)) return;
  if (import.meta.env.DEV && householdCode === DEMO_HOUSEHOLD_CODE) return;

  try {
    const key = { householdCode, step };
    const existing = await client.models.Progress.get(key);
    if (existing.errors?.length) throw new Error(existing.errors[0].message);
    if (existing.data) return;

    const result = await client.models.Progress.create({
      ...key,
      completedAt: new Date().toISOString(),
    });
    if (result.errors?.length) throw new Error(result.errors[0].message);
  } catch (err: unknown) {
    console.error(`Error recording progress step ${step}:`, err);
  }
}
