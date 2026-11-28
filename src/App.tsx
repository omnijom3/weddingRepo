import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes, BrowserRouter as Router } from 'react-router-dom';
import Layout from './components/Layout';
import NotificationSignupForm from './components/NotificationSignupForm';
import RequireInvite from './components/RequireInvite';
import { useRememberedHouseholdCode } from './lib/households';
import { RSVP_ENABLED } from './lib/featureFlags';

const Schedule = lazy(() => import('./pages/Schedule'));
const RSVP = lazy(() => import('./pages/RSVP'));
const Travel = lazy(() => import('./pages/Travel'));
const FAQ = lazy(() => import('./pages/FAQ'));
const Invite = lazy(() => import('./pages/Invite'));
const Admin = lazy(() => import('./pages/Admin'));

function HomeEntry() {
  const code = useRememberedHouseholdCode();
  return <Navigate to={`/i/${code}`} replace />;
}

export default function App() {
  return (
    <Router>
      <Layout>
        <Suspense fallback={null}>
          <Routes>
            <Route path="/i/:code" element={<Invite />} />
            <Route path="/admin" element={<Admin />} />
            <Route element={<RequireInvite />}>
              <Route path="/" element={<HomeEntry />} />
              <Route path="/schedule" element={<Schedule />} />
              <Route path="/rsvp" element={RSVP_ENABLED ? <RSVP /> : <NotificationSignupForm />} />
              <Route path="/travel" element={<Travel />} />
              <Route path="/faq" element={<FAQ />} />
            </Route>
          </Routes>
        </Suspense>
      </Layout>
    </Router>
  );
}
