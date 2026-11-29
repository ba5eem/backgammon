const results = [
  { label: 'Open Sage equity alone', loss: 1.503 },
  { label: 'Equity plus fitted styles', loss: 1.362 },
];

export function ModelEvidence() {
  return (
    <figure className="mk-model-evidence" role="group" aria-label="How well do the profiles predict human moves?">
      <figcaption>
        <strong>How well do the profiles predict human moves?</strong>
        <p>Checker-choice log loss on 3,022 decisions from matches held out during fitting. Lower is better.</p>
      </figcaption>
      <ul>
        {results.map(({ label, loss }) => (
          <li key={label}>
            <div><span>{label}</span><strong>{loss.toFixed(3)}</strong></div>
            <meter className="mk-chart-meter" min={0} max={1.6} value={loss} aria-label={label} aria-valuetext={loss.toFixed(3)} />
          </li>
        ))}
      </ul>
      <div className="mk-evidence-scale" aria-hidden="true"><span>0</span><span>1.6 log loss</span></div>
    </figure>
  );
}
