import type { Metadata } from 'next';
import { siteUrl } from '@/lib/site';
import {
  EndSection,
  NativeCapture,
  Tag,
  TextLink,
} from '../../../components/marketing/Marketing';

export const metadata: Metadata = {
  ...(siteUrl
    ? { alternates: { canonical: new URL('/engineering', siteUrl).href } }
    : {}),
  title: 'Engineering',
  description:
    'How Matchroom was built and tested, including its offline architecture, match replay audit and opponent calibration.',
};

const tiers = [
  ['Beginner', 36.4, '32.9–40.2%', 1105],
  ['Intermediate', 52.3, '48.6–55.8%', 1215],
  ['Expert', 64.0, '59.1–69.3%', 1300],
] as const;

export default function EngineeringPage() {
  return (
    <>
      <section className="mk-interior mk-engineering-hero">
        <div className="mk-wrap mk-interior-grid">
          <div>
            <Tag>ENGINEERING CASE STUDY</Tag>
            <h1>
              Built for the
              <br />
              <em>long game.</em>
            </h1>
          </div>
          <p>
            How Matchroom keeps the board responsive, a match recoverable and
            the opponent ladder grounded in measured play.
          </p>
        </div>
      </section>

      <section className="mk-section mk-paper">
        <div className="mk-wrap">
          <div className="mk-section-head">
            <div>
              <Tag>ARCHITECTURE</Tag>
              <h2>The board is the interface.</h2>
            </div>
            <p>
              Rules and match state sit below the UI. Animation helps the player
              follow a decision without changing its outcome.
            </p>
          </div>
          <ol className="mk-pipeline" aria-label="Live decision and persistence flow">
            <li><h3>Board input</h3><p>React Native or React submits a typed game action.</p></li>
            <li><h3>Legal outcomes</h3><p>The shared reducer applies dice and cube rules and validates the turn.</p></li>
            <li><h3>Evaluation</h3><p>Open Sage scores positions in a native queue or a Web Worker. The shared policy selects the opponent’s checker move.</p></li>
            <li><h3>Local commit</h3><p>The validated move updates the board, save slot and journal in SQLite or IndexedDB.</p></li>
          </ol>
          <div className="mk-case-grid">
            <div className="mk-case-copy">
              <article>
                <h3>Deterministic rules</h3>
                <p>
                  The game validates complete checker sequences before they can
                  be committed. Bar reentry, dice usage, scoring and Crawford
                  all belong to the same match state machine.
                </p>
              </article>
              <article>
                <h3>Offline match history</h3>
                <p>
                  On iPhone, a versioned SQLite journal keeps separate Career
                  and Practice saves. The transaction that records a result also
                  protects against duplicate rating changes after a restart.
                  The browser uses the same validated snapshot format with an
                  IndexedDB transaction.
                </p>
              </article>
              <article>
                <h3>Native work off the UI queue</h3>
                <p>
                  Open Sage loads bundled weights and scores moves on a native
                  serial queue. The React Native view can animate the selected
                  sequence one checker at a time. The browser compiles the
                  same evaluator to WebAssembly and isolates it in a dedicated
                  worker.
                </p>
              </article>
            </div>
            <div className="mk-engineering-device">
              <NativeCapture
                name="matchroom-ivory"
                alt="Matchroom on an iPhone 18 Pro Max simulator showing the light Ivory board and complete turn controls"
                label="Native view · iPhone 18 Pro Max simulator"
              />
            </div>
          </div>
        </div>
      </section>

      <section className="mk-section mk-paper mk-evidence">
        <div className="mk-wrap">
          <div className="mk-section-head">
            <div>
              <Tag>DESKTOP CALIBRATION</Tag>
              <h2>A ladder with evidence.</h2>
            </div>
            <p>
              We ran 3,000 seeded five-point matches. The roster calibration
              used a fixed reference panel and replayed each seed with the seats
              swapped.
            </p>
          </div>
          <figure className="mk-chart">
            <figcaption>
              <h3>Roster tier win rates</h3>
              <p>
                Against the desktop reference panel. The interval is a paired
                95% bootstrap range.
              </p>
            </figcaption>
            {tiers.map(([name, rate, interval, rating]) => (
              <div className="mk-chart-row" key={name}>
                <div>
                  <strong>{name}</strong>
                  <small>{rating} in-app rating</small>
                </div>
                <div className="mk-chart-track" aria-hidden="true">
                  <i style={{ width: `${rate}%` }} />
                </div>
                <div>
                  <strong>{rate.toFixed(1)}%</strong>
                  <small>{interval}</small>
                </div>
              </div>
            ))}
            <p className="mk-note">
              The 1,800 roster matches support relative tiers within Matchroom.
              The other 1,200 matches checked the adjustable practice setting.
              The highest tier is Expert.
            </p>
          </figure>
          <div className="mk-tech-split">
            <article>
              <h3>When estimates overlap</h3>
              <p>
                Adjacent presets with overlapping intervals are pooled. The tier
                ratings communicate an in-app difficulty range without implying
                a precise order for every fictional opponent.
              </p>
            </article>
            <article>
              <h3>Did the styles explain decisions?</h3>
              <p>
                On the match-grouped holdout of 3,022 decisions, checker-choice
                log loss improved from 1.503 for equity alone to 1.362 for the
                fitted mixture. Human recognition testing remains open.
              </p>
            </article>
          </div>
        </div>
      </section>

      <section className="mk-section mk-engineering-findings">
        <div className="mk-wrap">
          <div className="mk-section-head">
            <div>
              <Tag>VALIDATION</Tag>
              <h2>What was measured.</h2>
            </div>
            <p>
              Keep engine timings, simulator workflow tests and device release
              verification separate.
            </p>
          </div>
          <div className="mk-validation-grid">
            <article>
              <strong>82 ms</strong>
              <h3>First engine response</h3>
              <p>
                Physical iPhone 15 Pro in airplane mode. Eight synthetic cases
                ran; the visible p95 timings ranged from 0.02 to 0.56 ms. These
                figures exclude full-match interaction and are separate from
                browser performance.
              </p>
            </article>
            <article>
              <strong>3</strong>
              <h3>Native XCTest journeys</h3>
              <p>
                iPhone 18 Pro Max simulator on iOS 27.2. Career restore, a
                genuine Training recommendation and a rated result with review
                all passed in the recorded run.
              </p>
            </article>
            <article>
              <strong>34,748 KiB</strong>
              <h3>ARM64 Release artifact</h3>
              <p>
                Unsigned iPhoneOS build on disk. It verifies device-SDK
                compilation and linking. Signed installation and device
                profiling are separate checks.
              </p>
            </article>
          </div>
          <div className="mk-tech-split">
            <article>
              <h3>Browser evaluation</h3>
              <p>
                In desktop Chrome 158 on Apple Silicon, the production Web
                Worker initialized in 169.5 ms over loopback. Eight repeated
                2-ply opening evaluations ran at a median of 0.90 ms and a
                sample p95 of 62.70 ms. Cached repeats are faster than the
                first search.
              </p>
            </article>
            <article>
              <h3>Cold downloads</h3>
              <p>
                The homepage transferred about 145 kB of JavaScript in the
                recorded run, with no engine requests. The 13.44 MB engine
                package is requested on first evaluation or when players
                prepare offline play.
              </p>
            </article>
          </div>
          <TextLink href="/technology#engine-lab" inverse>
            Explore the engine and training data
          </TextLink>
        </div>
      </section>
      <EndSection title="See it from the board." />
    </>
  );
}
