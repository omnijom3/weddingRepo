import PageHeader from '../components/PageHeader';
import { wedding } from '../data/wedding';

export default function Schedule() {
  return (
    <div className="page">
      <PageHeader title="Wedding Day Schedule" subtitle={`${wedding.date} • ${wedding.venue}`} />

      <div className="card">
        <h3 className="section-heading">Schedule to be confirmed</h3>
        <p>
          The full schedule for the day is still being finalised and will be shared here closer to
          the wedding.
        </p>
        <p>Check back soon for the full itinerary — we can&apos;t wait to celebrate with you!</p>
      </div>
    </div>
  );
}
