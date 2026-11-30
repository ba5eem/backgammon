import type { Metadata } from 'next';
import Image from 'next/image';
import donation from '@core/ui/preferences/bitcoin-support.json';
import { CopyBitcoinAddress } from '../../../components/marketing/CopyBitcoinAddress';

export const metadata: Metadata = {
  title: 'Support development',
  description:
    'Support the independent development of Backgammon with an optional Bitcoin contribution.',
};

export default function DonatePage() {
  return (
    <section className="mk-section mk-paper" aria-labelledby="donate-title">
      <div className="mk-wrap mk-donation">
        <div>
          <h1 id="donate-title">Support development</h1>
          <p>
            If you enjoy Backgammon, you can send an optional Bitcoin
            contribution. Every feature is free for everyone.
          </p>
        </div>
        <div className="mk-donation-payment">
          <Image
            unoptimized
            src={donation.qrPngDataUri}
            width={208}
            height={208}
            alt="Bitcoin receiving address QR code"
          />
          <div className="mk-donation-details">
            <h2>Bitcoin receiving address</h2>
            <p>
              Use the Bitcoin mainnet. Scan the QR code with your wallet or copy
              the address.
            </p>
            <code>{donation.address}</code>
            <CopyBitcoinAddress address={donation.address} />
          </div>
        </div>
      </div>
    </section>
  );
}
