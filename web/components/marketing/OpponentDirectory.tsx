'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Portrait } from './Marketing';

type Entry = {
  id: string;
  name: string;
  rating: number;
  tier: number;
  strength: number;
  species?: string;
  description: string;
  scoutingTitle: string;
  counterplay: string;
  title: string;
  bio: string;
  quote: string;
};

const pageSize = 18;

export function OpponentDirectory({
  entries,
  tiers,
}: {
  entries: Entry[];
  tiers: readonly string[];
}) {
  const [query, setQuery] = useState('');
  const [tier, setTier] = useState<number>();
  const [limit, setLimit] = useState(pageSize);
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const matches = entries.filter(entry => {
    if (tier !== undefined && entry.tier !== tier) return false;
    const searchable = `${entry.name} ${entry.description} ${entry.scoutingTitle} ${entry.title} ${entry.species ?? ''} ${
      tiers[entry.tier]
    }`.toLowerCase();
    return terms.every(term => searchable.includes(term));
  });
  return (
    <>
      <div className="mk-directory-controls">
        <div>
          <label htmlFor="opponent-search">Find an opponent</label>
          <input
            id="opponent-search"
            type="search"
            value={query}
            placeholder="Name or playing style"
            onChange={event => {
              setQuery(event.target.value);
              setLimit(pageSize);
            }}
          />
        </div>
        <div className="mk-tier-tabs" role="group" aria-label="Difficulty tier">
          <button
            type="button"
            aria-pressed={tier === undefined}
            onClick={() => {
              setTier(undefined);
              setLimit(pageSize);
            }}
          >
            All tiers
          </button>
          {tiers.map((name, index) => (
            <button
              type="button"
              key={name}
              aria-pressed={tier === index}
              onClick={() => {
                setTier(index);
                setLimit(pageSize);
              }}
            >
              {name}
            </button>
          ))}
        </div>
      </div>
      <p className="mk-directory-count" aria-live="polite">
        {matches.length} {matches.length === 1 ? 'opponent' : 'opponents'} found
      </p>
      <div className="mk-directory-grid">
        {matches.slice(0, limit).map(entry => (
          <article className="mk-directory-card" key={entry.id}>
            <div className="mk-directory-id">
              <Portrait id={entry.id} size={72} />
              <div>
                <p>{entry.title}</p>
                <h2>{entry.name}</h2>
              </div>
            </div>
            <div className="mk-directory-rating">
              <span>{tiers[entry.tier]}</span>
              {entry.species && <span>{entry.species}</span>}
              <span>{entry.rating} rating</span>
              <span>{Math.round(entry.strength * 100)}% strength</span>
            </div>
            <p>{entry.description}</p>
            <details className="mk-scouting">
              <summary>Scouting profile</summary>
              <h3>{entry.scoutingTitle}</h3>
              <p><strong>How to respond</strong> {entry.counterplay}</p>
              <p>{entry.bio}</p>
              <blockquote>{entry.quote}</blockquote>
            </details>
            <Link
              className="mk-text-link"
              href={`/play?opponent=${encodeURIComponent(entry.id)}`}
              prefetch={false}
              aria-label={`Challenge ${entry.name}`}
            >
              Challenge <span aria-hidden="true">↗</span>
            </Link>
          </article>
        ))}
      </div>
      {matches.length === 0 && (
        <p className="mk-no-results">
          Try another name, style or difficulty tier.
        </p>
      )}
      {matches.length > limit && (
        <button
          type="button"
          className="mk-button mk-more"
          onClick={() => setLimit(current => current + pageSize)}
        >
          Show more opponents
        </button>
      )}
    </>
  );
}
