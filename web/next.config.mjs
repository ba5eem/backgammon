import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { revalidationHeaders, siteHeaders } from './scripts/site-headers.mjs';

const directory = path.dirname(fileURLToPath(import.meta.url));
const staticExport = process.env.MATCHROOM_STATIC_EXPORT === '1';
const formatHeaders = headers =>
  Object.entries(headers).map(([key, value]) => ({ key, value }));

/** @type {import('next').NextConfig} */
const config = {
  output: staticExport ? 'export' : 'standalone',
  agentRules: false,
  outputFileTracingRoot: path.resolve(directory, '..'),
  poweredByHeader: false,
  webpack(config, { webpack }) {
    config.plugins.push(
      new webpack.NormalModuleReplacementPlugin(
        /(?:^|\/)NativeBackgammonEngine$/,
        path.join(directory, 'lib/engine-client.ts'),
      ),
    );
    return config;
  },
  ...(!staticExport && {
    async headers() {
      return [
        { source: '/:path*', headers: formatHeaders(siteHeaders(process.env.NODE_ENV !== 'production')) },
        { source: '/sw.js', headers: formatHeaders(revalidationHeaders) },
        { source: '/offline-manifest.json', headers: formatHeaders(revalidationHeaders) },
      ];
    },
  }),
};

export default config;
