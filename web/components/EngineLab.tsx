'use client';

import { useState } from 'react';
import { analyze, getEngineInfo, type AnalysisRequest, type AnalysisResult, type EngineInfo } from '../lib/engine-client';
import { checkerRows, engineFixtures, labBoard, percentile, type LabOpponent } from '../lib/engine-lab';
import { Board } from './game/Board';
import styles from './EngineLab.module.css';

const sampleCount = 8;
type Run = {
  info: EngineInfo;
  request: AnalysisRequest;
  analysis: AnalysisResult;
  localMs: number[];
  roundTripMs: number[];
};

export function EngineLab({ opponents }: { opponents: LabOpponent[] }) {
  const [fixtureIndex, setFixtureIndex] = useState(0);
  const [profile, setProfile] = useState('');
  const [depth, setDepth] = useState<1 | 2>(1);
  const [running, setRunning] = useState(false);
  const [run, setRun] = useState<Run>();
  const [error, setError] = useState('');

  const fixture = engineFixtures[fixtureIndex].request;
  const opponent = opponents.find(item => item.id === profile);

  async function benchmark() {
    setRunning(true);
    setRun(undefined);
    setError('');
    try {
      const info = await getEngineInfo();
      const request: AnalysisRequest = { ...engineFixtures[fixtureIndex].request, ply: depth };
      const localMs: number[] = [];
      const roundTripMs: number[] = [];
      let analysis: AnalysisResult | undefined;
      for (let sample = 0; sample < sampleCount; sample += 1) {
        const started = performance.now();
        analysis = await analyze({ ...request, id: `${request.id}-${sample}` });
        roundTripMs.push(performance.now() - started);
        localMs.push(analysis.elapsedMs);
      }
      if (analysis) setRun({ info, request, analysis, localMs, roundTripMs });
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'The local benchmark could not run.');
    } finally {
      setRunning(false);
    }
  }

  return (
    <section className={styles.lab} aria-labelledby="engine-lab-title">
      <div className={styles.heading}>
        <div>
          <h3 id="engine-lab-title">Engine lab</h3>
          <p>Run checker and doubling-cube evaluations on bundled positions. <a href="/engine/NOTICE.txt">Engine sources and licenses</a></p>
        </div>
        <span className={styles.runtime}>LOCAL WEBASSEMBLY</span>
      </div>
      <div className={styles.preview}><Board position={labBoard(fixture.board)} /></div>
      <form className={styles.form} onSubmit={event => { event.preventDefault(); benchmark(); }}>
        <label>
          Position
          <select value={fixtureIndex} onChange={event => setFixtureIndex(Number(event.target.value))} disabled={running}>
            {engineFixtures.map((fixture, index) => <option key={fixture.name} value={index}>{fixture.name}</option>)}
          </select>
        </label>
        <label>
          Search depth
          <select value={depth} onChange={event => setDepth(event.target.value === '2' ? 2 : 1)} disabled={running}>
            <option value="1">1-ply</option>
            <option value="2">2-ply</option>
          </select>
        </label>
        {fixture.kind === 'checker' && <label>
          Move policy
          <select value={profile} onChange={event => setProfile(event.target.value)} disabled={running}>
            <option value="">Open Sage · Top equity</option>
            {opponents.map(item => <option key={item.id} value={item.id}>{item.name} · {Math.round(100 * item.strength)}%</option>)}
          </select>
        </label>}
        <button type="submit" disabled={running}>{running ? 'Running benchmark…' : 'Run benchmark'}</button>
      </form>
      {fixture.kind === 'checker' && opponent && <p className={styles.context}>{opponent.description}</p>}
      <p className={styles.status} role="status">{running ? 'Running the benchmark.' : run && run.request.id === fixture.id && run.request.ply === depth ? 'Benchmark complete. Results follow.' : ''}</p>
      <div>
        {error && <p role="alert" className={styles.error}>{error}</p>}
        {run && run.request.id === fixture.id && run.request.ply === depth && (
          <>
            <p className={styles.context}>
              {engineFixtures.find(({ request }) => request.id === run.request.id)?.name} · {run.request.ply}-ply · {run.info.engine} {run.info.release} · {sampleCount} samples on this browser
            </p>
            <dl className={styles.metrics}>
              <div><dt>Worker startup</dt><dd>{run.info.initializationMs.toFixed(1)} ms</dd></div>
              <div><dt>Analysis median</dt><dd>{percentile(run.localMs, 0.5).toFixed(2)} ms</dd></div>
              <div><dt>Analysis p95</dt><dd>{percentile(run.localMs, 0.95).toFixed(2)} ms</dd></div>
              <div><dt>Round-trip median</dt><dd>{percentile(run.roundTripMs, 0.5).toFixed(2)} ms</dd></div>
            </dl>
            <RunChart samples={run.localMs} />
            {run.request.kind === 'checker' && run.analysis.kind === 'checker' && (
              <table className={styles.table}>
                <caption>{opponent ? `${opponent.name} uses the same fixed sample draw as the other profiles in this lab. ` : ''}Candidate moves from {run.analysis.analysis.moves.length} engine outcomes.</caption>
                <thead><tr><th scope="col">Move</th><th scope="col">Equity</th><th scope="col">Policy</th></tr></thead>
                <tbody>
                  {checkerRows(run.request, run.analysis, opponent).map(row => (
                    <tr key={row.key}><td>{row.move}</td><td>{row.equity.toFixed(3)}</td><td>{row.selected ? 'Selected' : ''}</td></tr>
                  ))}
                </tbody>
              </table>
            )}
            {run.analysis.kind === 'cube' && (
              <p className={styles.cube}>Cube recommendation <strong>{run.analysis.analysis.optimal_action}</strong></p>
            )}
          </>
        )}
      </div>
    </section>
  );
}

function RunChart({ samples }: { samples: number[] }) {
  const maximum = Math.max(0.01, ...samples);
  return (
    <figure className={styles.runChart}>
      <figcaption>
        <h4>Time per run</h4>
        <p>Engine time for each repeat. The first run can fill the engine cache.</p>
      </figcaption>
      <ol>
        {samples.map((value, index) => (
          <li key={index}>
            <span>Run {index + 1}</span>
            <meter min={0} max={maximum} value={value} aria-hidden="true" />
            <span>{value.toFixed(2)} ms</span>
          </li>
        ))}
      </ol>
    </figure>
  );
}
