import { cp } from 'node:fs/promises';

await cp('.next/static', '.next/standalone/web/.next/static', { recursive: true, force: true });
await cp('public', '.next/standalone/web/public', { recursive: true, force: true });
process.env.HOSTNAME = process.env.MATCHROOM_BIND_ADDRESS || '127.0.0.1';
await import('../.next/standalone/web/server.js');
