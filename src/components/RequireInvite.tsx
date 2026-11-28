import { Outlet } from 'react-router-dom';
import AccessGate from './AccessGate';
import { useRememberedHouseholdCode } from '../lib/households';

export default function RequireInvite() {
  const code = useRememberedHouseholdCode();
  return code ? <Outlet /> : <AccessGate />;
}
