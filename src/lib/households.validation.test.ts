import { beforeEach, describe, expect, it, vi } from 'vitest';

const {
  householdUpdate,
  rsvpGet,
  rsvpCreate,
  rsvpUpdate,
  progressGet,
  progressCreate,
  notificationGet,
  notificationCreate,
} = vi.hoisted(() => ({
  householdUpdate: vi.fn(),
  rsvpGet: vi.fn(),
  rsvpCreate: vi.fn(),
  rsvpUpdate: vi.fn(),
  progressGet: vi.fn(),
  progressCreate: vi.fn(),
  notificationGet: vi.fn(),
  notificationCreate: vi.fn(),
}));

vi.mock('./amplifyClient', () => ({
  client: {
    models: {
      Household: { get: vi.fn(), update: householdUpdate },
      RSVP: { get: rsvpGet, create: rsvpCreate, update: rsvpUpdate },
      Progress: { get: progressGet, create: progressCreate },
      NotificationSignup: { get: notificationGet, create: notificationCreate },
    },
  },
}));

vi.mock('./featureFlags', () => ({ RSVP_ENABLED: false, VALIDATION_MODE: true }));

import {
  addPlusOneToHousehold,
  recordProgress,
  rememberHouseholdCode,
  rememberedHouseholdCode,
  saveNotificationSignup,
  saveRsvps,
} from './households';

describe('validation mode', () => {
  beforeEach(() => {
    sessionStorage.clear();
    vi.clearAllMocks();
  });

  it('keeps the remembered household code in memory only', () => {
    rememberHouseholdCode('abc123');

    expect(rememberedHouseholdCode()).toBe('abc123');
    expect(sessionStorage.getItem('household-code')).toBeNull();
  });

  it('does not record progress', async () => {
    await recordProgress('abc123', 'invite-opened');

    expect(progressGet).not.toHaveBeenCalled();
    expect(progressCreate).not.toHaveBeenCalled();
  });

  it('refuses RSVP writes', async () => {
    await expect(saveRsvps('abc123', 'both', [])).rejects.toThrow(/Validation mode/);

    expect(rsvpGet).not.toHaveBeenCalled();
    expect(rsvpCreate).not.toHaveBeenCalled();
    expect(rsvpUpdate).not.toHaveBeenCalled();
    expect(sessionStorage.getItem('rsvp-saved-at:abc123')).toBeNull();
  });

  it('refuses plus-one writes', async () => {
    await expect(addPlusOneToHousehold('abc123', [], 'Alex')).rejects.toThrow(/Validation mode/);

    expect(householdUpdate).not.toHaveBeenCalled();
  });

  it('refuses notification writes', async () => {
    await expect(
      saveNotificationSignup({ householdCode: 'abc123', email: 'guest@example.com' }),
    ).rejects.toThrow(/Validation mode/);

    expect(notificationGet).not.toHaveBeenCalled();
    expect(notificationCreate).not.toHaveBeenCalled();
  });

  it('stores the demo code in sessionStorage so the full flow survives navigation', () => {
    rememberHouseholdCode('demo');

    expect(rememberedHouseholdCode()).toBe('demo');
    expect(sessionStorage.getItem('household-code')).toBe('demo');
  });

  it('lets the demo household bypass validation checks', async () => {
    const store = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => store.set(key, String(value)),
      removeItem: (key: string) => store.delete(key),
      clear: () => store.clear(),
    });

    await expect(recordProgress('demo', 'invite-opened')).resolves.toBeUndefined();
    await expect(saveRsvps('demo', 'both', [])).resolves.toBeUndefined();
    await expect(addPlusOneToHousehold('demo', [], 'Alex')).resolves.toEqual([
      { id: 'demo-plus-one', name: 'Alex' },
    ]);
    await expect(
      saveNotificationSignup({ householdCode: 'demo', email: 'demo@example.com' }),
    ).resolves.toBeUndefined();

    vi.unstubAllGlobals();
  });
});
