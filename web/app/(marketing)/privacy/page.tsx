import type { Metadata } from 'next';
import Link from 'next/link';
import { developerProfile } from '@core/ui/preferences/developerProfile';
import { siteUrl } from '@/lib/site';

export const metadata: Metadata = {
  title: 'Privacy policy',
  description: 'How Matchroom handles information on iPhone, on its website and in the browser game.',
  ...(siteUrl ? { alternates: { canonical: new URL('/privacy', siteUrl).href } } : {}),
};

export default function PrivacyPage() {
  return (
    <section className="mk-section mk-paper">
      <div className="mk-wrap mk-resource">
        <header>
          <h1>Privacy policy</h1>
          <p>Effective <time dateTime="2026-11-30">November 30, 2026</time>.</p>
          <p>Matchroom is developed by {developerProfile.name}. This policy covers the native iPhone app, the Matchroom website and the playable web app, including the installed progressive web app (PWA).</p>
        </header>

        <section>
          <h2>Native iPhone app</h2>
          <p>Matchroom stores app preferences, active games, saved rolls and moves, local player names, Career ratings and tournaments, match history and analysis on your iPhone. If you choose a profile photo, the app uses Apple’s system picker and saves a resized copy of the selected image with your local preferences.</p>
          <p>The backgammon engine and its models come with the app. Gameplay and analysis work offline. The native app never automatically sends game data or profile photos to the developer, and it contains no account, advertising, tracking, analytics or crash-reporting SDK. Apple may handle backups and operating-system diagnostics according to your settings and choices. See <a href="https://www.apple.com/legal/privacy/">Apple’s privacy information</a>.</p>
          <p>If you export or share a backup, match data or feedback, iOS opens a system picker, share sheet or an email draft where available. Feedback diagnostics are optional and shown in a preview before sharing. Your chosen destination determines where a copy goes.</p>
        </section>

        <section>
          <h2>Website</h2>
          <p>Microsoft Azure Static Web Apps serves the website and game files. When you connect, the host receives the technical request information needed to deliver and protect the site, including your IP address, requested path and browser headers. Microsoft handles service operations under its <a href="https://www.microsoft.com/en-us/privacy/privacystatement">privacy statement</a>.</p>
          <p>The site has no account, tracking cookies, advertising or visitor analytics, including Azure Application Insights. Matchroom has no server-side gameplay database. The website’s Engine Lab downloads the engine and model files for use in a local browser worker.</p>
        </section>

        <section>
          <h2>Playable web app and PWA</h2>
          <p>The browser game stores Career and Practice progress, active games, match history and analysis in IndexedDB. Board appearance and play preferences use browser local storage. Both the browser game and the installed web app run the engine on your device and keep game data in browser-managed storage.</p>
          <p>If you choose to download the game for offline play, a service worker caches the game and engine files. Initial use or download requires a connection. Matchroom reads selected backup files locally and downloads exports to your device.</p>
        </section>

        <section>
          <h2>Retention and deletion</h2>
          <p>Matchroom keeps local data until you reset it or remove it from the device. On iPhone, use Settings → Local data for Career and Practice controls, My Profile to remove your avatar photo, or Delete App to remove the app’s local container. Deleting the app leaves any previously exported files and existing Apple backups to be managed separately.</p>
          <p>On the web, use Settings → Local saves to download a backup or reset Career. Clearing Matchroom’s site data in your browser removes local saves, preferences and offline files. Browser policies can also remove site data. Export a backup first if you want to keep your progress.</p>
          <p>Microsoft handles any hosting service records under its own retention practices. Information you submit to a third-party service remains subject to that service’s policies and your account controls.</p>
        </section>

        <section>
          <h2>Other services and sharing</h2>
          <p>Matchroom does not sell personal information or share it for advertising or tracking. Its bundled dependencies, including the Open Sage engine, run locally. External links, including support, credits and store links, take you to the linked providers under their own privacy policies. Public GitHub support posts can be read by anyone. See <a href="https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement">GitHub’s privacy statement</a>.</p>
        </section>

        <section>
          <h2>Privacy rights and contact</h2>
          <p>Depending on your location, you may have rights to access, correct, delete or receive a copy of personal information, restrict or object to processing, or complain to your data protection authority. You can access and remove data kept on your device using the controls above. Matchroom’s developer cannot retrieve your local game data.</p>
          <p>For a general privacy question, contact {developerProfile.name} through <Link prefetch={false} href="/support">Matchroom support</Link>. Keep personal information out of public support posts. If you shared information with a service such as Apple, Microsoft or GitHub, its privacy information explains how to exercise rights concerning its own records.</p>
        </section>
      </div>
    </section>
  );
}
