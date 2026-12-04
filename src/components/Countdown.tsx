import { useEffect, useState } from 'react';
import { wedding } from '../data/wedding';
import { daysUntil } from '../lib/calendar';

function label(days: number): string {
  if (days > 1) return `${days} days to go`;
  if (days === 1) return '1 day to go';
  if (days === 0) return "Today's the day!";
  return 'Married!';
}

export default function Countdown() {
  const [days, setDays] = useState(() => daysUntil(wedding.dateISO));

  useEffect(() => {
    const timer = window.setInterval(() => setDays(daysUntil(wedding.dateISO)), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <p className="invite-countdown" aria-live="polite">
      {label(days)}
    </p>
  );
}
