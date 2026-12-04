import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import CinematicIntro from '../components/CinematicIntro';
import PageHeader from '../components/PageHeader';
import { introLines } from '../data/intro';
import { VALIDATION_MODE } from '../lib/featureFlags';
import { prefersReducedMotion } from '../lib/motion';
import {
  DEMO_HOUSEHOLD_CODE,
  findHousehold,
  recordProgress,
  rememberHouseholdCode,
  type Household,
} from '../lib/households';
import Home from './Home';

type LoadState =
  | { status: 'loading' }
  | { status: 'found'; household: Household }
  | { status: 'missing' }
  | { status: 'error' };

function introSeenKey(code: string) {
  return `intro-seen:${code}`;
}

export default function Invite() {
  const { code = '' } = useParams();
  const demoFullFlow = code === DEMO_HOUSEHOLD_CODE;
  const [state, setState] = useState<LoadState>({ status: 'loading' });
  const [introDone, setIntroDone] = useState(false);

  useEffect(() => {
    let active = true;

    findHousehold(code)
      .then((household) => {
        if (!active) return;
        if (household) {
          rememberHouseholdCode(household.householdCode);
          void recordProgress(household.householdCode, 'invite-opened');
          setState({ status: 'found', household });
        } else {
          setState({ status: 'missing' });
        }
      })
      .catch((err: unknown) => {
        console.error('Error loading invitation:', err);
        if (active) setState({ status: 'error' });
      });

    return () => {
      active = false;
    };
  }, [code]);

  const markIntroDone = useCallback(() => {
    if (!VALIDATION_MODE || demoFullFlow) sessionStorage.setItem(introSeenKey(code), 'true');
    setIntroDone(true);
    void recordProgress(code, 'intro-complete');
  }, [code, demoFullFlow]);

  const replayIntro = useCallback(() => setIntroDone(false), []);

  useEffect(() => {
    if (VALIDATION_MODE && !demoFullFlow) {
      setIntroDone(true);
      return;
    }

    const replayForDemo = demoFullFlow;
    if ((!replayForDemo && sessionStorage.getItem(introSeenKey(code))) || prefersReducedMotion()) {
      setIntroDone(true);
    }
  }, [code, demoFullFlow]);

  if (state.status === 'loading') return null;

  if (state.status === 'found') {
    return (
      <>
        {VALIDATION_MODE && (
          <div className="validation-banner validation-banner--invite" role="status">
            {demoFullFlow ? (
              <>
                Demo mode · full flow enabled · <strong>{state.household.householdCode}</strong> ·{' '}
                {state.household.greetingName}
              </>
            ) : (
              <>
                Validation mode · <strong>{state.household.householdCode}</strong> ·{' '}
                {state.household.greetingName}
              </>
            )}
          </div>
        )}
        {!introDone && (
          <CinematicIntro lines={introLines(state.household.greetingName)} onDone={markIntroDone} />
        )}
        <Home household={state.household} onReplayIntro={replayIntro} />
      </>
    );
  }

  return (
    <div className="card rsvp-card">
      <PageHeader title="Invitation not found" />
      <p className="rsvp-deadline">
        {state.status === 'missing'
          ? 'Please check the link on your invitation and try again.'
          : 'Something went wrong loading your invitation. Please try again.'}
      </p>
    </div>
  );
}
