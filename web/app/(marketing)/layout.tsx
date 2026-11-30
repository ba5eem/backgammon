import Link from 'next/link';
import type { ReactNode } from 'react';
import { developerProfile } from '@core/ui/preferences/developerProfile';
import { Brand, PlayLink } from '../../components/marketing/Marketing';
import './marketing.css';

const navigation = [
  ['Opponents', '/opponents'],
  ['Technology', '/technology'],
  ['Engineering', '/engineering'],
  ['Support', '/support'],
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
      <main id="main-content" tabIndex={-1}>{children}</main>
      <footer className="mk-footer">
        <div className="mk-wrap mk-foot-inner">
          <div>
            <Brand />
          </div>
          <nav aria-label="Matchroom resources">
            {navigation.map(([label, href]) => (
              <Link prefetch={false} href={href} key={href}>
                {label}
              </Link>
            ))}
            <Link prefetch={false} href="/accessibility">Accessibility</Link>
            <Link prefetch={false} href="/privacy">Privacy policy</Link>
            <Link prefetch={false} href="/donate">Support development</Link>
            <Link prefetch={false} href="/#developer">About the developer</Link>
          </nav>
        </div>
        <nav className="mk-wrap mk-social" aria-label="Find Baseem online">
          <h2>Find me online</h2>
          <ul>
            <li><a href="https://github.com/ba5eem">GitHub</a></li>
            <li><a href={developerProfile.linkedin}>LinkedIn</a></li>
            <li><a href={developerProfile.cyclebyte}>Cyclebyte</a></li>
            <li><a href="https://baseem.dev">Portfolio and résumé</a></li>
          </ul>
        </nav>
      </footer>
    </div>
  );
}
