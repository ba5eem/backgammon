import type { MetadataRoute } from 'next';
import { siteUrl } from '@/lib/site';

export default function sitemap(): MetadataRoute.Sitemap {
  if (!siteUrl) return [];
  return ['', '/play', '/opponents', '/technology', '/engineering', '/accessibility', '/donate'].map(path => ({
    url: `${siteUrl}${path || '/'}`,
  }));
}
