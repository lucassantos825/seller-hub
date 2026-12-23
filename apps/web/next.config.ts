import type { NextConfig } from 'next';
import withPWA from 'next-pwa';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  experimental: {
    optimizePackageImports: ['lucide-react'],
  },
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: '*.mercadolivre.com' },
      { protocol: 'https', hostname: '*.mercadolibre.com' },
      { protocol: 'https', hostname: '*.shopee.com' },
      { protocol: 'https', hostname: '*.shopee.co.id' },
      { protocol: 'https', hostname: '*.shopee.vn' },
      { protocol: 'https', hostname: '*.shopee.ph' },
      { protocol: 'https', hostname: '*.shopee.sg' },
      { protocol: 'https', hostname: '*.shopee.tw' },
      { protocol: 'https', hostname: '*.shopee.th' },
      { protocol: 'https', hostname: '*.shopee.com.my' },
      { protocol: 'https', hostname: 'lh3.googleusercontent.com' },
      { protocol: 'https', hostname: 'platform-lookaside.fbsbx.com' },
    ],
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-DNS-Prefetch-Control', value: 'on' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'origin-when-cross-origin' },
        ],
      },
    ];
  },
};

const withPWAConfig = withPWA({
  dest: 'public',
  register: true,
  skipWaiting: true,
  disable: process.env.NODE_ENV === 'development',
  runtimeCaching: [
    {
      urlPattern: /^https:\/\/.*\.supabase\.co\/.*/i,
      handler: 'NetworkFirst',
      options: {
        cacheName: 'supabase-api',
        expiration: { maxEntries: 100, maxAgeSeconds: 60 * 60 * 24 },
        networkTimeoutSeconds: 10,
      },
    },
    {
      urlPattern: /^https:\/\/.*\.mercadolivre\.com\/.*/i,
      handler: 'NetworkFirst',
      options: {
        cacheName: 'mercadolivre-api',
        expiration: { maxEntries: 50, maxAgeSeconds: 60 * 60 },
        networkTimeoutSeconds: 15,
      },
    },
    {
      urlPattern: /^https:\/\/.*\.shopee\.com\/.*/i,
      handler: 'NetworkFirst',
      options: {
        cacheName: 'shopee-api',
        expiration: { maxEntries: 50, maxAgeSeconds: 60 * 60 },
        networkTimeoutSeconds: 15,
      },
    },
    {
      urlPattern: /\.(?:png|jpg|jpeg|svg|gif|webp|avif)$/i,
      handler: 'CacheFirst',
      options: {
        cacheName: 'images',
        expiration: { maxEntries: 200, maxAgeSeconds: 60 * 60 * 24 * 30 },
      },
    },
  ],
});

export default withPWAConfig(nextConfig);