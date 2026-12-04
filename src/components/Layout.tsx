import type { ReactNode } from 'react';
import { Link, NavLink } from 'react-router-dom';
import FloralBorder from './FloralBorder';
import { VALIDATION_MODE } from '../lib/featureFlags';
import { DEMO_HOUSEHOLD_CODE, useRememberedHouseholdCode } from '../lib/households';

const navItems = [
  { to: '/', label: 'Home', end: true },
  { to: '/schedule', label: 'Schedule' },
  { to: '/rsvp', label: 'RSVP' },
  { to: '/travel', label: 'Travel' },
  { to: '/faq', label: 'FAQ' },
];

export default function Layout({ children }: { children: ReactNode }) {
  const code = useRememberedHouseholdCode();

  return (
    <div className="site">
      <FloralBorder />
      {VALIDATION_MODE && (
        <div className="validation-banner" role="status">
          {code === DEMO_HOUSEHOLD_CODE
            ? 'Demo mode — full flow enabled'
            : 'Validation mode — changes are not saved'}
        </div>
      )}
      <nav className="site-nav">
        <div className="site-nav-inner">
          <Link to="/" className="site-brand">
            Rosie & Joe
          </Link>
          {code && (
            <div className="site-links">
              {navItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    isActive ? 'site-link site-link--active' : 'site-link'
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </div>
          )}
        </div>
      </nav>
      <main className="site-main">{children}</main>
      <footer className="site-footer">
        <a
          href="https://www.vecteezy.com/free-png/floral-border-png"
          target="_blank"
          rel="noopener noreferrer"
        >
          Floral Border Png PNGs by Vecteezy
        </a>
      </footer>
    </div>
  );
}
