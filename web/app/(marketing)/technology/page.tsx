import type { Metadata } from 'next';
import { siteUrl } from '@/lib/site';
import { roster } from '@core/opponents/roster';
import { strengthBands } from '@core/opponents/strengthBands';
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
    'Fit five regularized checker policies from anonymized choice patterns. Build additional profiles from mixes of those fitted weights.',
  ],
  [
    'Choose a legal move',
    'Use the opponent’s strength to set an equity band. Within that band, playing style changes the chance of each legal move. Dice draws stay independent.',
  ],
] as const;

export default function TechnologyPage() {
  const samples = strengthBands.flatMap(band => {
    const opponent = roster.find(item => item.strength === band.strength);
    if (!opponent) return [];
    const { id, name, strength, weights, description } = opponent;
    return [{ id, name, strength, weights, description }];
  });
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
              <h2>Inside the decision.</h2>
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
              <h3>Two independent knobs</h3>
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
                Look at both sides
                <br />
                of a decision.
              </h2>
            </div>
            <p>
              Inspect a backgammon position and compare available moves. The lab
              loads the Open Sage WebAssembly build and its model assets when
              you run an evaluation.
            </p>
          </div>
          <EngineLab opponents={samples} />
        </div>
      </section>

      <section className="mk-section mk-data-strip">
        <div className="mk-wrap mk-model-grid">
          <div>
            <Tag>TRAINING DATA</Tag>
            <h2>
              A record
              <br />
              of real play.
            </h2>
          </div>
          <div>
            <p>
              Arkadium describes its backgammon dataset as human gameplay and
              marks it CC BY 4.0. Our replay verified 2,634 complete matches and
              retained 142,317 nonforced checker decisions.
            </p>
            <p>
              Only aggregate fitted coefficients and fictional profile metadata
              go into the roster. The archive has an access gate whose separate
              terms require a signed-in review.
            </p>
            <a
              className="mk-text-link mk-inverse-link"
              href="https://huggingface.co/datasets/ArkadiumInc/ArkadiumBackgammon"
            >
              View the dataset card <span aria-hidden="true">↗</span>
            </a>
          </div>
        </div>
      </section>
      <EndSection title="Put a style to the test." />
    </>
  );
}
