import Link from 'next/link';
import type { Metadata } from 'next';
import { siteUrl } from '@/lib/site';
import {
  EndSection,
  NativeCapture,
  PlayLink,
  Portrait,
  Tag,
  TextLink,
} from '../../components/marketing/Marketing';

export const metadata: Metadata = siteUrl
  ? { alternates: { canonical: new URL('/', siteUrl).href } }
  : {};

const preview = [
  {
    id: 'flint-v1',
    name: 'Flint',
    style: 'Takes the shot',
    description: 'Looks for chances to hit an exposed checker.',
  },
  {
    id: 'mica-v1',
    name: 'Mica',
    style: 'Keeps it covered',
    description: 'Favors moves that leave fewer blots in contact.',
  },
  {
    id: 'swift-v1',
    name: 'Swift',
    style: 'Makes a run for it',
    description: 'Looks for chances to bring back checkers forward.',
  },
];

export default function LandingPage() {
  return (
    <>
      <section className="mk-hero">
        <div className="mk-wrap mk-hero-grid">
          <div className="mk-hero-copy">
            <Tag>BACKGAMMON · WEB &amp; IPHONE</Tag>
            <h1>
              Every roll.
              <br />A <em>better move.</em>
            </h1>
            <p>
              Matchroom is backgammon against opponents with distinct ways to
              play. Start a match, find your style, and watch your game improve.
            </p>
            <div className="mk-actions">
              <PlayLink />
              <TextLink href="/technology" inverse>
                Explore the AI
              </TextLink>
            </div>
          </div>
          <div className="mk-hero-stage">
            <div className="mk-board-glow" aria-hidden="true" />
            <div className="mk-hero-device">
              <NativeCapture
                name="matchroom-board"
                alt="Matchroom on iPhone with the walnut board, a roll of three and one, and the turn controls visible"
                priority
              />
            </div>
            <div className="mk-hero-caption">
              <span aria-hidden="true" />
              Actual iPhone simulator capture
            </div>
          </div>
        </div>
        <div className="mk-wrap mk-hero-facts" aria-label="Matchroom facts">
          <div>
            <strong>100</strong>
            <span>Fictional opponents</span>
          </div>
          <div>
            <strong>5</strong>
            <span>Strength bands</span>
          </div>
          <div>
            <strong>1</strong>
            <span>Engine shared by iOS and web</span>
          </div>
        </div>
      </section>

      <section className="mk-section mk-paper">
        <div className="mk-wrap">
          <div className="mk-section-head">
            <div>
              <Tag>THE GAME</Tag>
              <h2>Play with intention.</h2>
            </div>
            <p>
              Go from a quick practice game to a rated match, then revisit the
              choices that shaped it.
            </p>
          </div>
          <div className="mk-editorial-grid">
            <article className="mk-proof">
              <div className="mk-proof-content">
                <h3>Build a career</h3>
                <p>
                  Take on the opponent ladder in five-point matches. Follow your
                  local career rating, first wins and tier unlocks.
                </p>
              </div>
              <NativeCapture
                name="matchroom-career"
                alt="Matchroom iPhone Career dashboard showing a rating trend and a quick-match option"
                label="Career on iPhone"
              />
            </article>
            <article className="mk-proof">
              <div className="mk-proof-content">
                <h3>Practice your way</h3>
                <p>
                  Pick a match length and adjust a fictional opponent’s strength
                  while keeping their playing style.
                </p>
              </div>
              <NativeCapture
                name="matchroom-training"
                alt="Native Matchroom training screen with analysis of a checker position"
                label="Training on iPhone"
              />
            </article>
            <article className="mk-proof">
              <div className="mk-proof-content">
                <h3>Go back to the board</h3>
                <p>
                  Browse your match history and review checker play and
                  doubling-cube decisions independently.
                </p>
              </div>
              <NativeCapture
                name="matchroom-review"
                alt="Matchroom native rated match result and entry to decision review"
                label="Match review on iPhone"
              />
            </article>
          </div>
        </div>
      </section>

      <section className="mk-section mk-roster-preview">
        <div className="mk-wrap">
          <div className="mk-section-head">
            <div>
              <Tag>THE OPPONENTS</Tag>
              <h2>
                Different minds.
                <br />
                Same board.
              </h2>
            </div>
            <p>
              Meet three of the original five fictional profiles. The full field
              spans Beginner, Intermediate and Expert.
            </p>
          </div>
          <div className="mk-preview-grid">
            {preview.map(profile => (
              <article className="mk-preview-card" key={profile.id}>
                <Portrait id={profile.id} size={88} />
                <div>
                  <p className="mk-profile-style">{profile.style}</p>
                  <h3>{profile.name}</h3>
                  <p>{profile.description}</p>
                  <Link
                    href={`/play?opponent=${profile.id}`}
                    prefetch={false}
                    className="mk-text-link"
                  >
                    Challenge {profile.name} <span aria-hidden="true">↗</span>
                  </Link>
                </div>
              </article>
            ))}
          </div>
          <TextLink href="/opponents" inverse>
            Browse all 100 opponents
          </TextLink>
        </div>
      </section>

      <section className="mk-section mk-paper mk-section-model">
        <div className="mk-wrap mk-model-grid">
          <div>
            <Tag>BEHIND THE BOARD</Tag>
            <h2>
              Human moves.
              <br />
              Fictional players.
            </h2>
          </div>
          <div>
            <p>
              We replayed publicly documented Arkadium backgammon logs on
              Hugging Face, validated the legal moves and fitted checker-play
              tendencies. On iPhone, Open Sage evaluates the options, and each
              fictional profile weighs those options differently.
            </p>
            <TextLink href="/technology">How the profiles work</TextLink>
          </div>
        </div>
      </section>
      <EndSection />
    </>
  );
}
