import Link from 'next/link';
import type { ReactNode } from 'react';
import { Brand, PlayLink } from '../../components/marketing/Marketing';
import './marketing.css';

const navigation = [
  ['Opponents', '/opponents'],
  ['Technology', '/technology'],
  ['Engineering', '/engineering'],
] as const;

export default function MarketingLayout({ children }: { children: ReactNode }) {
  return (
    <div className="mk-site">
      <a className="mk-skip" href="#main-content">
        Skip to content
      </a>
      <header className="mk-nav">
        <div className="mk-wrap mk-nav-inner">
          <Brand />
          <nav aria-label="Explore Matchroom">
            {navigation.map(([label, href]) => (
              <Link prefetch={false} href={href} key={href}>
                {label}
              </Link>
            ))}
          </nav>
          <PlayLink compact />
        </div>
      </header>
      <main id="main-content">{children}</main>
      <footer className="mk-footer">
        <div className="mk-wrap mk-foot-inner">
          <div>
            <Brand />
            <p>Backgammon for the curious player.</p>
          </div>
          <nav aria-label="Matchroom resources">
            {navigation.map(([label, href]) => (
              <Link prefetch={false} href={href} key={href}>
                {label}
              </Link>
            ))}
            <Link prefetch={false} href="/play">
              Play
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
