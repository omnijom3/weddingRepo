import { describe, expect, it, vi } from 'vitest';

vi.mock('./amplifyClient', () => ({ client: { models: {} } }));
vi.mock('./featureFlags', () => ({ RSVP_ENABLED: false, VALIDATION_MODE: false }));

import { parseGuestList, serializeGuestList } from './households';

describe('parseGuestList', () => {
  it('parses the JSON strings stored in the backend', () => {
    expect(
      parseGuestList(['{"id":"smith-1","name":"Anna Smith"}', '{"id":"smith-2","name":"Ben"}']),
    ).toEqual([
      { id: 'smith-1', name: 'Anna Smith' },
      { id: 'smith-2', name: 'Ben' },
    ]);
  });

  it('accepts object entries for local and legacy data', () => {
    expect(parseGuestList([{ id: 'a-1', name: 'Alex' }])).toEqual([{ id: 'a-1', name: 'Alex' }]);
  });

  it('ignores malformed entries', () => {
    expect(parseGuestList(['not json', '{"id":1}', null, { id: 'a-1' }])).toEqual([]);
  });
});

describe('serializeGuestList', () => {
  it('round-trips guests through the backend format', () => {
    const guests = [{ id: 'a-1', name: 'Alex' }];

    expect(parseGuestList(serializeGuestList(guests))).toEqual(guests);
  });
});
