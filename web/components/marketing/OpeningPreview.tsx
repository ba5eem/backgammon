'use client';

import { useEffect, useRef } from 'react';
import { legalTurns, startingBoard } from '@core/game/rules';
import { Board } from '../game/Board';

const opening = startingBoard();
const makeFive = legalTurns(opening, 'player', [3, 1]).find(({ steps }) =>
  steps[0]?.from === 8 && steps[0].to === 5 && steps[1]?.from === 6 && steps[1].to === 5,
);

export function OpeningPreview() {
  const stage = useRef<HTMLElement>(null);

  useEffect(() => {
    const element = stage.current;
    if (!element) return;
    const observer = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.intersectionRatio >= 0.3)) return;
      element.dataset.animate = 'true';
      observer.disconnect();
    }, { threshold: 0.3 });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <figure className="mk-opening-stage" ref={stage}>
      <div className="mk-opening-perspective">
        <div className="mk-opening-board" role="img" aria-label="Backgammon board after the opening 3–1 makes the 5-point">
          <div aria-hidden="true">
            <Board position={makeFive?.board ?? opening} theme="ivory" showNumbers={false} />
            <div className="mk-opening-dice">
              <span className="mk-opening-die"><i /><i /><i /></span>
              <span className="mk-opening-die"><i /></span>
            </div>
          </div>
        </div>
      </div>
      <figcaption className="mk-opening-caption">Opening 3–1 · making the 5-point</figcaption>
    </figure>
  );
}
