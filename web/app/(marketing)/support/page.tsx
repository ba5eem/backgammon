import type { Metadata } from 'next';
import Link from 'next/link';
import { developerProfile } from '@core/ui/preferences/developerProfile';
import { siteUrl, supportIssuesUrl } from '@/lib/site';

export const metadata: Metadata = {
  title: 'Support',
  description: 'Get help playing Matchroom, recovering local saves, setting up offline play and reporting an issue.',
  ...(siteUrl ? { alternates: { canonical: new URL('/support', siteUrl).href } } : {}),
};

export default function SupportPage() {
  return (
    <section className="mk-section mk-paper">
      <div className="mk-wrap mk-resource">
        <header>
          <h1>Matchroom support</h1>
          <p>Get help with a match, look after your saves or tell the developer what you’d like to see next.</p>
          <p><a href="#contact">Contact the developer</a></p>
        </header>

        <section>
          <h2>Frequently asked questions</h2>
          <h3>How do I play a turn?</h3>
          <p>Roll the dice, select one of your checkers and choose a legal destination. Each die is a move of that many points. Doubles give four moves of the same value. Re-enter any checker on the bar before moving others. Use Undo before confirming your turn. Bring all your checkers into your home board, then bear them off. The first player to bear off every checker wins the game.</p>
          <h3>What does the doubling cube do?</h3>
          <p>When the cube is available, you can offer to double the value of the game before rolling. Your opponent can accept or pass. Passing ends the game at the previous cube value. The cube affects match points and involves no stakes or payment.</p>
          <h3>Which mode should I choose?</h3>
          <p>Play <strong>Career</strong> for rated five-point matches against the fictional roster. Your rating, results and progress stay on your device. Choose <strong>Practice</strong> to try opponents, match lengths, difficulty and physical dice without affecting your Career rating. Career and Practice save separately.</p>
          <h3>What does AI difficulty change?</h3>
          <p>Roster difficulty runs from First Steps through Developing, Club and Advanced to Expert. Lower settings let opponents consider a wider range of legal moves. Higher settings keep their choices closer to the engine’s top evaluations. Opponent style influences the choice within that range. Difficulty leaves the dice unchanged.</p>
          <p>In Practice, adjust <strong>Difficulty</strong> on iPhone or <strong>Strength</strong> in the browser for a roster opponent.</p>
        </section>

        <section>
          <h2>Save data and offline play</h2>
          <p><strong>iPhone.</strong> Gameplay and analysis run offline after installation. Go to Settings → Local data → Transfer or reset Career to share or restore a backup. A restore replaces Career and Practice progress on that device. Save a backup before deleting the app or moving to another iPhone.</p>
          <p><strong>Browser and installed web app.</strong> Open <Link prefetch={false} href="/play">the game</Link>, then Settings → Offline &amp; installation → Download for offline play. Stay connected until you see “Ready to play offline.” In Settings → Local saves, download a backup or choose a file to restore it. Saves are tied to the browser or installed web app’s storage and the website address.</p>
        </section>

        <section>
          <h2>Troubleshooting</h2>
          <ul>
            <li><strong>A checker will not move.</strong> Check for a checker on the bar and confirm a legal destination for the dice you have left. If there are no legal moves, pass the turn.</li>
            <li><strong>The web game does not open offline.</strong> Reconnect and open the game, then check that the offline download finishes. Keep browser site data enabled. If it reports an update, close all Matchroom tabs and installed windows before reopening.</li>
            <li><strong>A save looks missing.</strong> Check that you’re in the right mode and, on the web, the original browser profile and site address. If you have a backup, review it before approving a restore.</li>
            <li><strong>The board or engine is unresponsive.</strong> Reopen Matchroom. On the web, try closing other Matchroom tabs and reopening while connected. Avoid clearing site data until you have a backup.</li>
          </ul>
          <p>See <Link prefetch={false} href="/accessibility">accessibility and keyboard controls</Link> for board navigation and motion settings.</p>
        </section>

        <section id="contact" tabIndex={-1}>
          <h2>Report a bug or request a feature</h2>
          <p>Contact {developerProfile.name}, the Matchroom developer, through the project’s issue tracker. For a bug, include the iPhone or browser version, the Matchroom version if available, the game mode, the steps you took, and what you expected to happen. For a feature request, describe what you want to do and where it would help.</p>
          <p>GitHub requires an account to post, and reports are public. Keep personal details, save files and any screenshots with private information out of the issue.</p>
          <p><a href={supportIssuesUrl}>Open GitHub Issues</a></p>
          <p>Read the <Link prefetch={false} href="/privacy">Privacy policy</Link> for details about local game data and sharing.</p>
        </section>
      </div>
    </section>
  );
}
