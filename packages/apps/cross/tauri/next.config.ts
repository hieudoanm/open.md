import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  turbopack: {
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
      },
      '*.md': {
        loaders: ['raw-loader'],
        as: '*.js',
      },
    },
  },

  output: 'export',
  trailingSlash: true,
  images: { unoptimized: true },
};

export default nextConfig;
