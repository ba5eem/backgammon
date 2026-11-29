const siteOrigin = process.env.NEXT_PUBLIC_SITE_URL?.trim();

export const siteUrl = siteOrigin && /^https?:\/\//.test(siteOrigin)
  ? new URL(siteOrigin).origin
  : undefined;

export const description = 'Free, offline backgammon for iPhone with 100 fictional AI opponents. No ads, purchases, accounts, or tracking.';

export const arkadiumDatasetUrl = 'https://huggingface.co/datasets/ArkadiumInc/ArkadiumBackgammon';

const storeListing = process.env.NEXT_PUBLIC_APP_STORE_URL?.trim();
export const appStoreUrl = storeListing && /^https:\/\/apps\.apple\.com\/[^?#]+\/id\d+(?:[?#].*)?$/.test(storeListing)
  ? storeListing
  : undefined;
