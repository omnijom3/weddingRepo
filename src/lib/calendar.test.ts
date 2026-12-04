import { describe, expect, it } from 'vitest';
import { daysUntil, weddingIcs } from './calendar';

describe('weddingIcs', () => {
  it('builds an all-day event for the wedding date', () => {
    const ics = weddingIcs(new Date('2026-01-01T00:00:00Z'));

    expect(ics).toContain('BEGIN:VCALENDAR');
    expect(ics).toContain('DTSTART;VALUE=DATE:20270813');
    expect(ics).toContain('DTEND;VALUE=DATE:20270814');
    expect(ics).toContain('SUMMARY:Rosie & Joe Wedding');
    expect(ics).toContain('DTSTAMP:20260101T000000Z');
    expect(ics.endsWith('\r\n')).toBe(true);
  });

  it('escapes commas in the location', () => {
    expect(weddingIcs()).toContain('LOCATION:Conyngham Arms Hotel\\, ');
  });
});

describe('daysUntil', () => {
  it('counts whole calendar days to the wedding', () => {
    expect(daysUntil('2027-08-13', new Date('2027-08-01T23:30:00Z'))).toBe(12);
  });

  it('returns zero on the wedding day', () => {
    expect(daysUntil('2027-08-13', new Date('2027-08-13T12:00:00Z'))).toBe(0);
  });
});
