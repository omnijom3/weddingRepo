import { wedding } from '../data/wedding';

function icsDate(dateISO: string): string {
  return dateISO.replace(/-/g, '');
}

function nextDay(dateISO: string): string {
  const date = new Date(`${dateISO}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + 1);
  return date.toISOString().slice(0, 10);
}

function escapeIcs(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\n/g, '\\n');
}

export function weddingIcs(now: Date = new Date()): string {
  const stamp = `${now.toISOString().replace(/[-:]/g, '').split('.')[0]}Z`;
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Rosie & Joe Wedding//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:rosie-joe-wedding-${wedding.dateISO}@rosieandjoewedding.com`,
    `DTSTAMP:${stamp}`,
    `DTSTART;VALUE=DATE:${icsDate(wedding.dateISO)}`,
    `DTEND;VALUE=DATE:${icsDate(nextDay(wedding.dateISO))}`,
    `SUMMARY:${escapeIcs(`${wedding.couple} Wedding`)}`,
    `LOCATION:${escapeIcs(`${wedding.venue}, ${wedding.venueAddress}`)}`,
    `DESCRIPTION:${escapeIcs(
      `Join us to celebrate our wedding day. Full schedule to be confirmed.`,
    )}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ];
  return `${lines.join('\r\n')}\r\n`;
}

export function daysUntil(dateISO: string, now: Date = new Date()): number {
  const target = new Date(`${dateISO}T00:00:00Z`).getTime();
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  return Math.ceil((target - today) / 86_400_000);
}

export function downloadIcs(filename = 'rosie-joe-wedding.ics'): void {
  const url = URL.createObjectURL(
    new Blob([weddingIcs()], { type: 'text/calendar;charset=utf-8' }),
  );
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
