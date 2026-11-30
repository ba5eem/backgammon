import { BuildCredits } from '../../components/marketing/BuildCredits';
import { OpeningPreview } from '../../components/marketing/OpeningPreview';
import Link from 'next/link';
import type { Metadata } from 'next';
import { getRosterOpponent } from '@core/opponents/roster';
import { developerProfile } from '@core/ui/preferences/developerProfile';
import { appStoreUrl, arkadiumDatasetUrl, siteUrl } from '@/lib/site';
import { labProfiles } from '@/lib/engine-lab-profiles';
import { ArkadiumCredit } from '@/components/ArkadiumCredit';
import { HomeLab } from '../../components/marketing/HomeLab';
import { ModelEvidence } from '../../components/marketing/ModelEvidence';
import {
  EndSection,
  NativeCapture,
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
  },
  {
    id: 'mica-v1',
    name: 'Mica',
    style: 'Keeps it covered',
  },
  {
    id: 'swift-v1',
    name: 'Swift',
    style: 'Makes a run for it',
  },
];

export default function LandingPage() {
  return (
    <>
      <section className="mk-hero" aria-labelledby="home-title">
        <div className="mk-wrap mk-hero-copy">
          <h1 id="home-title">Backgammon</h1>
          <p className="mk-hero-lead">Play against 100 AI opponents with styles drawn from real matches.</p>
          <div className="mk-actions">
            <Link className="mk-button mk-primary" href="/play" prefetch={false}>Play in browser</Link>
            <a className="mk-button mk-play-secondary" href="#engine-lab">Try the Engine Lab</a>
          </div>
        </div>
        <OpeningPreview />
      </section>

      <section className="mk-section mk-fair-play" id="fair-play" aria-labelledby="fair-play-title">
        <div className="mk-wrap">
          <h2 id="fair-play-title">Fair play and privacy</h2>
          <p className="mk-fair-play-promise"><strong>Completely free.</strong> No ads, in-app purchases, subscriptions, accounts, or tracking.</p>
          <div className="mk-fair-play-details">
            <article>
              <h3>Same dice for both players</h3>
              <p>You and the AI use the same random dice source. Difficulty changes how the opponent plays its roll. Open Dice Statistics to see how often each face came up, or bring your own physical dice in Practice.</p>
            </article>
            <article>
              <h3>Replay your matches</h3>
              <p>Step through the rolls, checker moves, and doubling decisions in your saved match history. Pick your opponent and pace, and set the difficulty in Practice.</p>
            </article>
            <article>
              <h3>Your game stays on your device</h3>
              <p>Saves, ratings, and reviews are stored locally. You can export or reset your game data in Settings.</p>
              <Link className="mk-source-link" prefetch={false} href="/privacy">Read the privacy policy</Link>
            </article>
          </div>
        </div>
      </section>

      <section className="mk-section mk-build" id="engine-lab" aria-labelledby="home-lab-heading">
        <div className="mk-wrap">
          <div className="mk-build-grid">
            <div className="mk-build-story">
              <h2 id="home-lab-heading">How I built the opponents</h2>
              <p>I replayed Arkadium’s match logs from <a className="mk-source-link" href={arkadiumDatasetUrl}>Hugging Face</a> to reconstruct each position, then fitted preferences for moves such as hitting an exposed checker or keeping checkers covered. Open Sage scores the legal moves and each profile weighs them differently.</p>
              <p>Pick a position, run the engine in your browser, and see how its top move compares with a fictional opponent’s pick.</p>
              <ArkadiumCredit className="mk-dataset-credit" />
              <TextLink href="/engineering">Read the case study</TextLink>
            </div>
            <ModelEvidence />
          </div>
          <HomeLab opponents={labProfiles} />
        </div>
      </section>

      <section className="mk-section mk-paper" id="iphone" aria-labelledby="iphone-title">
        <div className="mk-wrap">
          <div className="mk-section-head">
            <div>
              <h2 id="iphone-title">Matchroom for iPhone</h2>
              {appStoreUrl && (
                <a className="mk-text-link" href={appStoreUrl}>Download on the App Store</a>
              )}
            </div>
            <p>
              Play a rated match, practice a position, or review your moves after a game.
            </p>
          </div>
          <div className="mk-editorial-grid">
            <article className="mk-proof">
              <div className="mk-proof-content">
                <h3>Build a career</h3>
                <p>
                  Take on the opponent ladder in five-point matches. Follow your
                  local career rating and first wins against each opponent.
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
                <h3>Practice matches</h3>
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
                <h3>Review your moves</h3>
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
              <h2>Meet the opponents</h2>
            </div>
            <p>
              Start with a hitter, a careful defender, or an opponent who likes to run.
            </p>
          </div>
          <div className="mk-preview-grid">
            {preview.map(profile => (
              <article className="mk-preview-card" key={profile.id}>
                <Portrait id={profile.id} size={88} />
                <div>
                  <p className="mk-profile-style">{profile.style}</p>
                  <h3>{profile.name}</h3>
                  <p>{getRosterOpponent(profile.id)?.description}</p>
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

      <section className="mk-section mk-paper" aria-labelledby="home-built-with">
        <div className="mk-wrap">
          <div className="mk-section-head">
            <h2 id="home-built-with">Built with Codex and Superpowers</h2>
            <p>I chose the direction and tested the game on iPhone. Codex helped build and verify it with the Superpowers workflow.</p>
          </div>
          <BuildCredits />
          <TextLink href="/engineering#built-with">Read the build retrospective</TextLink>
        </div>
      </section>

      <section className="mk-section mk-developer" id="developer" aria-labelledby="developer-title">
        <div className="mk-wrap mk-section-head">
          <div>
            <h2 id="developer-title">About the developer</h2>
          </div>
          <div className="mk-developer-details">
            <p>I’m {developerProfile.name}. I built Backgammon to make solo play feel more like facing different opponents, using real match data to shape how each one plays.</p>
            <p>I’m open to software engineering roles. If you have an app or website in mind, I can help build it through Cyclebyte.</p>
            <div className="mk-actions">
              <a className="mk-button mk-primary" href={developerProfile.linkedin}>Connect with Baseem on LinkedIn</a>
              <TextLink href={developerProfile.cyclebyte} inverse>Discuss a project with Cyclebyte</TextLink>
            </div>
          </div>
        </div>
      </section>

      <EndSection title="Start a match" />
    </>
  );
}
