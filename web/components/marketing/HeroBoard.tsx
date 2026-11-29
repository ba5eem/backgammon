import { legalTurns, startingBoard } from '@core/game/rules';
import { Board } from '../game/Board';

const opening = startingBoard();
const makeFive = legalTurns(opening, 'player', [3, 1]).find(({ steps }) =>
  steps[0]?.from === 8 && steps[0].to === 5 && steps[1]?.from === 6 && steps[1].to === 5,
);

export function HeroBoard() {
  return (
    <figure className="mk-hero-stage">
      <div className="mk-hero-perspective">
        <div className="mk-hero-board" role="img" aria-label="Backgammon board after the opening 3–1 makes the 5-point">
          <div aria-hidden="true">
            <Board position={makeFive?.board ?? opening} theme="ivory" />
          </div>
        </div>
      </div>
      <figcaption className="mk-hero-caption">Opening 3–1 · making the 5-point</figcaption>
    </figure>
  );
}
