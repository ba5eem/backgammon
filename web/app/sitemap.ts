import type { MetadataRoute } from 'next';
import { siteUrl } from '@/lib/site';

export const dynamic = 'force-static';

export default function sitemap(): MetadataRoute.Sitemap {
  if (!siteUrl) return [];
  return ['', '/play', '/opponents', '/technology', '/engineering', '/accessibility', '/privacy', '/support', '/donate'].map(path => ({
    url: `${siteUrl}${path || '/'}`,
  }));
}
