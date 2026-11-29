'use client';

import { lazy, Suspense, useState } from 'react';
import type { LabOpponent } from '../../lib/engine-lab';

const EngineLab = lazy(() => import('../EngineLab').then(module => ({ default: module.EngineLab })));

export function HomeLab({ opponents }: { opponents: LabOpponent[] }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button className="mk-button mk-primary" type="button" aria-expanded={open} aria-controls="homepage-lab-panel"
        onClick={() => setOpen(value => !value)}>
        {open ? 'Close the interactive lab' : 'Open the interactive lab'}
      </button>
      <div id="homepage-lab-panel" hidden={!open}>
        {open && <Suspense fallback={<p role="status">Loading the Engine Lab…</p>}><EngineLab opponents={opponents} /></Suspense>}
      </div>
    </>
  );
}
