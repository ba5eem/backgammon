import { BuildCredits } from './BuildCredits';

export function BuildRetrospective() {
  return (
    <section className="mk-section mk-build" id="built-with" aria-labelledby="retrospective-title">
      <div className="mk-wrap">
        <div className="mk-section-head">
          <div>
            <h2 id="retrospective-title">How I worked with Codex</h2>
          </div>
          <p>I set the product direction, picked the design, and tested on my iPhone. Codex implemented the game and website, ran checks, and revised the build from my feedback. Superpowers helped structure that work from brainstorming through code review.</p>
        </div>
        <BuildCredits />
        <dl className="mk-build-metrics">
          <div><dt>Prompts and replies</dt><dd>72</dd></div>
          <div><dt>Recorded Codex turn time</dt><dd>6h 57m</dd></div>
        </dl>
        <details className="mk-metric-notes">
          <summary>How I counted</summary>
          <p>From the first brief on November 25 through the opponent directory fix on November 30, 2026. The prompt count includes my messages, approvals, and attachment or voice feedback. The clock covers 66 recorded turns in the main project chat. It excludes gaps between turns, including quota-reset waits that happened in those gaps. The log can’t separate waits within a turn or time I spent testing on my own.</p>
        </details>
        <div className="mk-prompt-review">
          <article>
            <h3>What worked</h3>
            <p>I got the clearest results when I paired a request with evidence. On-device feedback identified the board shift during AI moves. Screenshots made styling problems concrete, and the offline and no-scroll requirements gave Codex behavior it could verify. I kept early design decisions for review and later delegated implementation and testing once the direction was clear.</p>
          </article>
          <article>
            <h3>What I’d improve</h3>
            <p>My broad finish-the-app requests gave Codex room to work, but left release readiness open to interpretation. Next time I’d define separate checks for the browser build and physical-device release. I’d also give subjective requests a reference and a testable outcome earlier, such as showing both dice and each checker move without shifting the board.</p>
          </article>
        </div>
      </div>
    </section>
  );
}
