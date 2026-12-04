import { useState } from 'react';
import { Link } from 'react-router-dom';
import Countdown from '../components/Countdown';
import Envelope from '../components/Envelope';
import PetalShower from '../components/PetalShower';
import { downloadIcs } from '../lib/calendar';
import { recordProgress, type Household } from '../lib/households';
import './Home.css';

function InvitationCard({
  household,
  onReplayIntro,
}: {
  household?: Household;
  onReplayIntro?: () => void;
}) {
  return (
    <div className="invite-card card-sliding-smooth">
      <h1 className="invite-title">Rosie & Joe</h1>
      <p className="invite-subtitle">Are Getting Married</p>

      <div className="invite-details">
        <p>
          <strong>Date:</strong> Friday, August 13th, 2027
        </p>
        <p>
          <strong>Venue:</strong> Conyngham Arms Hotel, Slane, Co. Meath
        </p>
      </div>

      {household && <p className="invite-greeting">Dear {household.greetingName},</p>}

      <p className="invite-body">
        We are overjoyed to celebrate our wedding day surrounded by our favourite people. Explore
        our itinerary, travel guides, and let us know if you can make it!
      </p>

      <Countdown />

      <div className="invite-actions">
        <Link to="/rsvp" className="btn btn-primary">
          RSVP Now
        </Link>
        <Link to="/schedule" className="btn btn-outline">
          View Schedule
        </Link>
        <button type="button" className="btn btn-outline" onClick={() => downloadIcs()}>
          Add to calendar
        </button>
        {onReplayIntro && (
          <button type="button" className="btn btn-outline" onClick={onReplayIntro}>
            Replay intro
          </button>
        )}
      </div>
    </div>
  );
}

export default function Home({
  household,
  onReplayIntro,
}: {
  household?: Household;
  onReplayIntro?: () => void;
}) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div
      style={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        minHeight: '75vh',
        padding: '10px 0',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {isOpen && <PetalShower />}

      <div className="envelope-scene">
        <Envelope
          isOpen={isOpen}
          onOpen={() => {
            setIsOpen(true);
            if (household) void recordProgress(household.householdCode, 'envelope-opened');
          }}
        >
          {isOpen && <InvitationCard household={household} onReplayIntro={onReplayIntro} />}
        </Envelope>
      </div>
    </div>
  );
}
