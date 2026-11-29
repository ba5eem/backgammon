import type { Metadata } from 'next';
import Link from 'next/link';
import { siteUrl } from '@/lib/site';

export const metadata: Metadata = {
  title: 'Accessibility',
  description: 'Keyboard controls, board labels and motion settings in Matchroom.',
  ...(siteUrl ? { alternates: { canonical: new URL('/accessibility', siteUrl).href } } : {}),
};

export default function AccessibilityPage() {
  return (
    <section className="mk-section mk-paper">
      <div className="mk-wrap mk-accessibility">
        <h1>Accessibility</h1>
        <section>
          <h2>Keyboard controls</h2>
          <p>Press Tab to find the skip link on each page. In the game, use Tab to reach a checker’s point and Enter or Space to select it. Move focus to your destination and activate it to move the checker. The Roll, Undo and Confirm controls are also buttons.</p>
          <p>In Safari on Mac, use Option-Tab if Tab skips links. <a href="https://support.apple.com/guide/safari/keyboard-shortcuts-and-gestures-cpsh003/mac">Safari keyboard shortcuts</a></p>
        </section>
        <section>
          <h2>Board and turn information</h2>
          <p>Playable points include point numbers and checker counts in their labels. Destination labels indicate legal moves. Dice values have text labels, and the game announces turn status.</p>
        </section>
        <section>
          <h2>Motion and appearance</h2>
          <p>Matchroom follows your device’s reduced-motion preference. In game Settings you can adjust the opponent’s pace, choose a board finish and turn legal-move highlights on or off.</p>
        </section>
        <section>
          <h2>Engine Lab results</h2>
          <p>The lab reports timings as text as well as in a chart. Candidate moves, equity and the selected move are available in a table.</p>
        </section>
        <Link className="mk-button mk-primary" prefetch={false} href="/play">Open the game</Link>
      </div>
    </section>
  );
}
