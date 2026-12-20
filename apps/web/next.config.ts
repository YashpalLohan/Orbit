import type { NextConfig } from 'next';
import path from 'node:path';
import createMDX from '@next/mdx';

const withMDX = createMDX({ extension: /\.mdx?$/ });
const devScriptPolicy = process.env.NODE_ENV === 'development' ? " 'unsafe-eval'" : '';
const realtimeUrl = new URL(process.env.NEXT_PUBLIC_REALTIME_URL ?? 'http://localhost:4001');
const realtimeSocketProtocol = realtimeUrl.protocol === 'https:' ? 'wss:' : 'ws:';
const realtimeSocketOrigin = `${realtimeSocketProtocol}//${realtimeUrl.host}`;
const config: NextConfig = {
  outputFileTracingRoot: path.join(process.cwd(), '../..'),
  outputFileTracingIncludes: {
    '/*': [
      '../../node_modules/.pnpm/@prisma+client@*/node_modules/.prisma/client/**/*',
      '../../node_modules/.pnpm/@prisma+client@*/node_modules/@prisma/client/**/*',
    ],
  },
  pageExtensions: ['ts', 'tsx', 'md', 'mdx'],
  transpilePackages: ['@teamflow/db', '@teamflow/shared'],
  async headers() {
    return [{ source: '/:path*', headers: [
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'X-Frame-Options', value: 'DENY' },
      { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
      { key: 'Content-Security-Policy', value: `default-src 'self'; base-uri 'self'; frame-ancestors 'none'; object-src 'none'; form-action 'self'; img-src 'self' data: blob: https:; font-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'${devScriptPolicy}; connect-src 'self' ${realtimeUrl.origin} ${realtimeSocketOrigin} https: wss:;` },
    ] }];
  },
  webpack(webpackConfig) {
    webpackConfig.resolve.extensionAlias = {
      ...webpackConfig.resolve.extensionAlias,
      '.js': ['.ts', '.tsx', '.js'],
    };
    return webpackConfig;
  },
};
export default withMDX(config);
