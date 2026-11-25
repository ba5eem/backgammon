import React, { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  initialWindowMetrics,
  SafeAreaProvider,
  SafeAreaView,
} from 'react-native-safe-area-context';
import { analyze, type AnalysisRequest } from './src/engine/EngineClient';
import fixturesJSON from './src/engine/fixtures.json';

const fixtures = fixturesJSON as {
  name: string;
  request: Omit<AnalysisRequest, 'id' | 'ply'>;
}[];
const sampleCount = 20;

type Row = {
  name: string;
  ply: 1 | 2;
  p50: string;
  p95: string;
  detail: string;
};

function isTimeout(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    error.code === 'ANALYSIS_TIMEOUT'
  );
}

function percentile(timings: number[], fraction: number): string {
  const measured = timings[Math.ceil(sampleCount * fraction) - 1];
  return measured === undefined ? '>1,000 ms' : `${measured.toFixed(2)} ms`;
}

function BenchmarkScreen() {
  const [running, setRunning] = useState(false);
  const [rows, setRows] = useState<Row[]>([]);
  const [firstResponse, setFirstResponse] = useState<number>();
  const [error, setError] = useState('');

  async function run() {
    setRunning(true);
    setRows([]);
    setFirstResponse(undefined);
    setError('');
    const measured: Row[] = [];
    try {
      const firstStarted = Date.now();
      const firstRequest = {
        ...fixtures[0].request,
        id: 'first',
        ply: 1,
      } as AnalysisRequest;
      try {
        await analyze(firstRequest);
      } catch (failure) {
        if (!isTimeout(failure)) throw failure;
      }
      setFirstResponse(Date.now() - firstStarted);
      for (const ply of [1, 2] as const) {
        for (const fixture of fixtures) {
          const timings: number[] = [];
          let detail = '';
          for (let sample = 0; sample < sampleCount; sample++) {
            const request = {
              ...fixture.request,
              id: `${ply}-${fixture.name}-${sample}`,
              ply,
            } as AnalysisRequest;
            try {
              const result = await analyze(request);
              timings.push(result.elapsedMs);
              if (result.kind === 'checker') {
                const { moves } = result.analysis;
                detail = moves.length
                  ? `${
                      moves.length
                    } legal positions · Top equity ${moves[0].equity.toFixed(
                      3,
                    )}`
                  : 'No legal checker move';
              } else {
                detail = result.analysis.optimal_action;
              }
            } catch (failure) {
              if (!isTimeout(failure)) throw failure;
            }
          }
          timings.sort((left, right) => left - right);
          measured.push({
            name: fixture.name,
            ply,
            p50: percentile(timings, 0.5),
            p95: percentile(timings, 0.95),
            detail:
              timings.length < sampleCount
                ? [detail, `${sampleCount - timings.length} timed out`]
                    .filter(Boolean)
                    .join(' · ')
                : detail,
          });
          setRows([...measured]);
        }
      }
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : String(failure));
    } finally {
      setRunning(false);
    }
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" />
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.heading} accessibilityRole="header">
          On-device engine benchmark
        </Text>
        <Text style={styles.muted}>
          Open Sage · 20 samples per position and search depth
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ busy: running, disabled: running }}
          disabled={running}
          onPress={run}
          style={styles.button}
        >
          <Text style={styles.buttonText}>
            {running ? 'Running benchmark…' : 'Run benchmark'}
          </Text>
        </Pressable>
        {firstResponse !== undefined && (
          <Text style={styles.muted}>
            First response: {firstResponse.toFixed(1)} ms
          </Text>
        )}
        {!!error && (
          <Text style={styles.error} accessibilityRole="alert">
            {error}
          </Text>
        )}
        {rows.map(row => (
          <View key={`${row.ply}-${row.name}`} style={styles.row}>
            <Text style={styles.label}>
              {row.name} · {row.ply}-ply
            </Text>
            <Text style={styles.muted}>{row.detail}</Text>
            <Text style={styles.muted}>
              p50 {row.p50} · p95 {row.p95}
            </Text>
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <SafeAreaProvider initialMetrics={initialWindowMetrics}>
      <BenchmarkScreen />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#14181c' },
  content: { padding: 22, paddingBottom: 35, gap: 10 },
  heading: { color: '#f2f7f6', fontSize: 30, fontWeight: '700' },
  muted: { color: '#a4b4ba', fontSize: 15 },
  button: {
    backgroundColor: '#7ce5d8',
    borderRadius: 12,
    marginVertical: 6,
    minHeight: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  buttonText: { color: '#112522', fontSize: 16, fontWeight: '700' },
  row: { borderTopColor: '#303d45', borderTopWidth: 1, paddingTop: 8, gap: 3 },
  label: { color: '#f2f7f6', fontSize: 16, fontWeight: '600' },
  error: { color: '#f7bd90', fontSize: 15 },
});
