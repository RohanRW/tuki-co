import type { NextConfig } from 'next';

const securityHeaders = [
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
];

const nextConfig: NextConfig = {
  distDir: process.env.NEXT_DIST_DIR || '.next',
  serverExternalPackages: ['sharp'],
  // The /api/media route reads files from disk, so bundle the committed uploads (logos) with it on Vercel.
  outputFileTracingIncludes: {
    '/api/media/[...key]': ['./public/uploads/**/*'],
  },
  images: {
    // WebP only: AVIF takes seconds to encode on a photo's first request, which shoppers felt as lag.
    formats: ['image/webp'],
    // Catalog photos rarely change; keep optimised copies for a week instead of re-encoding every minute.
    minimumCacheTTL: 60 * 60 * 24 * 7,
    localPatterns: [
      {
        pathname: '/catalog/**',
      },
      {
        pathname: '/uploads/**',
      },
      {
        pathname: '/api/media/**',
      },
    ],
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'res.cloudinary.com',
      },
      {
        protocol: 'https',
        hostname: '**.amazonaws.com',
      },
      {
        protocol: 'https',
        hostname: '**.r2.cloudflarestorage.com',
      },
    ],
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: securityHeaders,
      },
    ];
  },
};

export default nextConfig;
