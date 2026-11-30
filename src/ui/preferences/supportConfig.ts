import bitcoinSupport from './bitcoin-support.json';

export type ReleaseSupport = {
  developer?: string;
  supportEmail?: string;
  appStoreUrl?: string;
  appStoreReviewUrl?: string;
  bitcoin?: {
    enabled: boolean;
    address?: string;
    qrPngDataUri?: string;
  };
};

// Keep in sync with MARKETING_VERSION and CURRENT_PROJECT_VERSION in Xcode.
export const releaseVersion = { version: '1.0', build: '1' };

const releaseSite = 'https://matchroom.cyclebyte.dev';
export const releaseLinks = {
  engineering: `${releaseSite}/engineering`,
  privacy: `${releaseSite}/privacy`,
  support: `${releaseSite}/support`,
};

export const releaseSupport: ReleaseSupport = {
  // Website contributions stay separate from the initial iOS release.
  bitcoin: { ...bitcoinSupport, enabled: false },
};

export function appStoreLink(value?: string) {
  const link = value?.trim();
  return link && /^(https|itms-apps):\/\/apps\.apple\.com\//i.test(link)
    ? link
    : undefined;
}

export function mailDraft(email: string, subject: string, body: string) {
  return `mailto:${email}?subject=${encodeURIComponent(
    subject,
  )}&body=${encodeURIComponent(body)}`;
}

export function feedbackRecipient(value?: string) {
  const email = value?.trim();
  return email && /^[a-z0-9._+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(email)
    ? email
    : undefined;
}

export function bitcoinPayment(config: ReleaseSupport['bitcoin']) {
  const address = config?.address?.trim();
  const qr = config?.qrPngDataUri;
  // The release operator must confirm the supplied address and independently
  // scan the offline-generated QR image before enabling this display.
  if (!config?.enabled || !address || !qr) return undefined;
  if (
    !/^(bc1[a-z0-9]{11,87}|[13][1-9A-HJ-NP-Za-km-z]{25,34})$/.test(address) ||
    !/^data:image\/png;base64,[A-Za-z0-9+/]+={0,2}$/.test(qr)
  ) {
    return undefined;
  }
  return { address, qr };
}
