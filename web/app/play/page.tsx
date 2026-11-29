import type { Metadata } from 'next';
import { siteUrl } from '@/lib/site';
import { Suspense } from 'react';
import { PlayRoom } from '@/components/game/PlayRoom';

export const metadata: Metadata = {
  title: 'Play Backgammon',
  description: 'Play a rated career match or practise backgammon against the Matchroom roster. Your matches and rating stay on this device.',
  ...(siteUrl ? { alternates: { canonical: new URL('/play', siteUrl).href } } : {}),
};

export default function PlayPage() {
  return <Suspense fallback={<p>Opening the board…</p>}><PlayRoom /></Suspense>;
}
