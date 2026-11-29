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
          <div><dt>Prompts and replies</dt><dd>49</dd></div>
          <div><dt>Recorded Codex turn time</dt><dd>5h 46m</dd></div>
        </dl>
        <details className="mk-metric-notes">
          <summary>How I counted</summary>
          <p>From the first brief on November 25 to the homepage refresh checkpoint on November 29, 2026. The prompt count includes my messages, approvals, and attachment or voice feedback. The clock adds up the project’s recorded Codex turn windows once each, through the checkpoint. Gaps between turns, including any quota-reset waits in those gaps, are excluded. Waits inside an open turn could not be separated. The figure measures recorded Codex time and omits my independent testing.</p>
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
