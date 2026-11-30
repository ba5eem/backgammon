import type { Metadata } from 'next';
import { siteUrl } from '@/lib/site';
import { roster } from '@core/opponents/roster';
import { strengthBand, strengthBands } from '@core/opponents/strengthBands';
import { OpponentDirectory } from '../../../components/marketing/OpponentDirectory';
import { Tag } from '../../../components/marketing/Marketing';

export const metadata: Metadata = {
  ...(siteUrl
    ? { alternates: { canonical: new URL('/opponents', siteUrl).href } }
    : {}),
  title: 'Opponents',
  description:
    'Find a Matchroom opponent across five difficulty bands. Explore and challenge the full fictional roster.',
};

export default function OpponentsPage() {
  const entries = roster.map(
    ({ id, name, rating, strength, description, profile, scouting }) => ({
      id,
      name,
      rating,
      tier: strengthBands.findIndex(band => band.strength === strength),
      strength,
      species: strengthBand(strength)?.speciesLabel,
      description,
      scoutingTitle: scouting.title,
      counterplay: scouting.counterplay,
      title: profile.title,
      bio: profile.bio,
      quote: profile.quote,
    }),
  );
  return (
    <>
      <section className="mk-interior mk-opponents-hero">
        <div className="mk-wrap mk-interior-grid">
          <div>
            <Tag>THE MATCHROOM ROSTER</Tag>
            <h1>
              Pick a player.
              <br />
              <em>Find your match.</em>
            </h1>
          </div>
          <p>
            Start with humans and meet amphibians, insectoids, avians, and stone beings
            as you explore the five difficulty bands.
          </p>
        </div>
      </section>
      <section className="mk-section mk-paper mk-directory-section">
        <div className="mk-wrap">
          <OpponentDirectory entries={entries} tiers={strengthBands.map(band => band.name)} />
        </div>
      </section>
    </>
  );
}
