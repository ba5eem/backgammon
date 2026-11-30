import { arkadiumDatasetUrl, arkadiumLicenseUrl } from '@/lib/site';

export function ArkadiumCredit({ className }: { className?: string }) {
  return (
    <p className={className}>
      Arkadium Inc. (2026), <a href={arkadiumDatasetUrl}>Arkadium Backgammon Dataset</a>{' '}
      <cite>Human Gameplay with Board Screenshots</cite>, Hugging Face. Licensed under{' '}
      <a href={arkadiumLicenseUrl}>CC BY 4.0</a>. Matchroom replays and validates the logs,
      fits five aggregate playing styles, then blends their weights to create additional
      fictional opponents. Matchroom is independent of Arkadium Inc.
    </p>
  );
}
