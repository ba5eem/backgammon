'use client';

import { useState } from 'react';
import { readCareerBackup } from '@core/storage/careerStorage';
import type { createBrowserCareer } from '@/lib/storage';
import styles from './play.module.css';

type Career = ReturnType<typeof createBrowserCareer>;
const limit = 32 * 1024 * 1024;

export function LocalData({ storage, unavailable }: { storage?: Career; unavailable: boolean }) {
  const [reset, setReset] = useState(false);
  const [message, setMessage] = useState('');
  const [working, setWorking] = useState(false);
  const [candidate, setCandidate] = useState<{ source: string; count: number }>();
  const disabled = !storage || working || unavailable;

  async function run(action: (career: Career) => Promise<void>) {
    if (!storage || disabled) return;
    setWorking(true);
    setMessage('');
    try {
      await action(storage);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not handle your backup.');
    } finally {
      setWorking(false);
    }
  }

  return <details className={styles.details}>
    <summary>Local saves</summary>
    <p className={styles.note}>Export a backup to move your Career and Practice progress between installations.</p>
    <div className={styles.actions}>
      <button className={styles.secondary} disabled={disabled} type="button" onClick={() => void run(async career => {
        const source = await career.exportBackup();
        const url = URL.createObjectURL(new Blob([source], { type: 'application/json' }));
        const link = document.createElement('a');
        link.href = url;
        link.download = 'matchroom-career.json';
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        setMessage('Backup downloaded.');
      })}>Download backup</button>
      <label className={styles.field}>
        Choose a backup file
        <input type="file" accept=".json,application/json" disabled={disabled} onChange={event => {
          const file = event.target.files?.[0];
          event.target.value = '';
          if (!file) return;
          setCandidate(undefined);
          void run(async () => {
            if (file.size > limit) throw Error('This backup is larger than 32 MB.');
            const source = await file.text();
            const preview = readCareerBackup(source);
            setCandidate({ source, count: preview.history.length });
          });
        }} />
      </label>
    </div>
    {candidate && <>
      <p className={styles.note}>This backup contains {candidate.count} completed matches. Restoring it replaces the current Career and Practice saves.</p>
      <div className={styles.actions}>
        <button className={styles.secondary} disabled={working} type="button" onClick={() => setCandidate(undefined)}>Cancel</button>
        <button className={styles.primary} disabled={disabled} type="button" onClick={() => void run(async career => {
          await career.restoreBackup(candidate.source);
          setCandidate(undefined);
          setMessage('Backup restored.');
        })}>Replace local progress</button>
      </div>
    </>}
    {!reset ? <button className={styles.secondary} disabled={disabled} type="button" onClick={() => setReset(true)}>Reset Career</button> : <>
      <p className={styles.note}>This clears your Career rating, matches, reviews, and saved tournament progress. Practice saves stay available.</p>
      <div className={styles.actions}>
        <button className={styles.secondary} type="button" onClick={() => setReset(false)}>Keep Career</button>
        <button className={styles.primary} disabled={disabled} type="button" onClick={() => void run(async career => {
          await career.resetMode('career');
          setReset(false);
          setMessage('Career reset.');
        })}>Confirm Career reset</button>
      </div>
    </>}
    {message && <p role="status" className={styles.note}>{message}</p>}
  </details>;
}
