import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  distDir: process.env.NEXT_DIST_DIR || '.next',
  images: {
    formats: ['image/avif', 'image/webp'],
    remotePatterns: process.env.CLOUDINARY_CLOUD_NAME && /^[a-zA-Z0-9_-]+$/.test(process.env.CLOUDINARY_CLOUD_NAME.trim()) ? [{
      protocol: 'https', hostname: 'res.cloudinary.com',
      pathname: `/${process.env.CLOUDINARY_CLOUD_NAME.trim()}/image/upload/**`, search: '',
    }] : [],
  },
  poweredByHeader: false,
  async headers() {
    return [{
      source: '/api/:path*',
      headers: [
        { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
        { key: 'Cache-Control', value: 'no-store' },
      ],
    }];
  },
};

export default nextConfig;
