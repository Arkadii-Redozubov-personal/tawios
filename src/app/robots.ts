import type { MetadataRoute } from 'next';
import { absoluteUrl, isSiteIndexable } from '@/lib/seo';

export default function robots(): MetadataRoute.Robots {
  if (!isSiteIndexable()) {
    // Allow crawling so search engines can read the page-level noindex directives.
    return { rules: { userAgent: '*', allow: '/', disallow: '/api/' } };
  }
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/api/'],
      },
    ],
    sitemap: absoluteUrl('/sitemap.xml'),
  };
}

