import type { Metadata } from 'next';
import { siteUrl } from '@/lib/site';
import { labProfiles } from '@/lib/engine-lab-profiles';
import { ArkadiumCredit } from '@/components/ArkadiumCredit';
import { EngineLab } from '../../../components/EngineLab';
import { EndSection, Tag } from '../../../components/marketing/Marketing';

export const metadata: Metadata = {
  ...(siteUrl
    ? { alternates: { canonical: new URL('/technology', siteUrl).href } }
    : {}),
  title: 'Technology',
  description:
    'From legal checker sequences to human-derived fictional opponents. See how Matchroom makes its decisions.',
};

const pipeline = [
  [
    'Replay the logs',
    'Replay rolls, checker sequences and cube events from the Arkadium match logs. Exclude a match when a game cannot be validated.',
  ],
  [
    'Score legal positions',
    'On iPhone and web, Open Sage ranks the legal checker endpoints and evaluates doubling-cube decisions.',
  ],
  [
    'Fit playing styles',
    'Fit five regularized checker policies from aggregate move choices. Build additional profiles from blends of those fitted weights.',
  ],
  [
    'Choose a legal move',
    'Use the opponent’s strength to set an equity band. Within that band, playing style changes the chance of each legal move. Dice draws stay independent.',
  ],
] as const;

export default function TechnologyPage() {
  return (
    <>
      <section className="mk-interior mk-tech-hero">
        <div className="mk-wrap mk-interior-grid">
          <div>
            <Tag>TECHNOLOGY</Tag>
            <h1>
              How an opponent
              <br />
              makes its <em>move.</em>
            </h1>
          </div>
          <p>
            Matchroom separates the rules of backgammon, the value of a position
            and an opponent’s preferred way to play it.
          </p>
        </div>
      </section>

      <section className="mk-section mk-paper">
        <div className="mk-wrap">
          <div className="mk-section-head">
            <div>
              <Tag>FROM LOG TO MOVE</Tag>
              <h2>From match logs to opponent styles</h2>
            </div>
            <p>
              Every turn starts with the legal moves. The engine and profile
              help choose between them.
            </p>
          </div>
          <ol className="mk-pipeline">
            {pipeline.map(([name, detail], index) => (
              <li key={name}>
                <span className="mk-pipeline-number">{index + 1}</span>
                <h3>{name}</h3>
                <p>{detail}</p>
              </li>
            ))}
          </ol>
          <div className="mk-tech-split">
            <article>
              <h3>One engine across platforms</h3>
              <p>
                Matchroom bundles the pinned Open Sage mobile library and its
                model assets. It runs on a serial queue on iPhone and in a
                Web Worker in the browser.
              </p>
              <a
                className="mk-text-link"
                href="https://pypi.org/project/bgsage/2.1.20261122/#files"
              >
                Open Sage source and model files{' '}
                <span aria-hidden="true">↗</span>
              </a>
            </article>
            <article>
              <h3>Strength and style</h3>
              <p>
                Strength determines how far from the top evaluation an opponent
                will consider playing. Its style weights choices such as
                hitting, leaving fewer blots, making home-board points and
                anchoring.
              </p>
            </article>
          </div>
        </div>
      </section>

      <section className="mk-section mk-paper mk-lab-section" id="engine-lab">
        <div className="mk-wrap">
          <div className="mk-section-head">
            <div>
              <Tag>INTERACTIVE LAB</Tag>
              <h2>
                Compare the next move
              </h2>
            </div>
            <p>
              Inspect a backgammon position and compare available moves. The lab
              loads the Open Sage WebAssembly build and its model assets when
              you run an evaluation.
            </p>
          </div>
          <EngineLab opponents={labProfiles} />
        </div>
      </section>

      <section className="mk-section mk-data-strip">
        <div className="mk-wrap mk-model-grid">
          <div>
            <Tag>TRAINING DATA</Tag>
            <h2>
              The Arkadium dataset
            </h2>
          </div>
          <div>
            <p>
              Our replay verified 2,634 complete matches and retained 142,317
              nonforced checker decisions. The roster includes fitted coefficients
              and fictional characters. The original gameplay archives and screenshots
              stay out of the app and web package.
            </p>
            <p>
              The source archive uses Hugging Face’s account access gate. The
              public dataset card shows CC BY 4.0 and provides the citation below.
            </p>
            <ArkadiumCredit className="mk-dataset-credit" />
            <p className="mk-dataset-credit">
              <a href="/third-party-notices.txt">Website dependency notices</a>
              {' · '}
              <a href="/engine/NOTICE.txt">Open Sage and browser runtime notices</a>
            </p>
          </div>
        </div>
      </section>
      <EndSection title="Play against an opponent" />
    </>
  );
}
