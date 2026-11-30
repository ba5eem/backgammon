'use client';

import { useState } from 'react';

export function CopyBitcoinAddress({ address }: { address: string }) {
  const [message, setMessage] = useState('');

  async function copy() {
    try {
      await navigator.clipboard.writeText(address);
      setMessage('Address copied.');
    } catch {
      setMessage('Select the address above to copy it manually.');
    }
  }

  return (
    <div>
      <button className="mk-button mk-primary" type="button" onClick={copy}>
        Copy Bitcoin address
      </button>
      <p className="mk-donation-status" role="status">
        {message}
      </p>
    </div>
  );
}
