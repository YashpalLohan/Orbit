import type { NextConfig } from 'next';
import createMDX from '@next/mdx';

const withMDX = createMDX({ extension: /\.mdx?$/ });
const config: NextConfig = {
  pageExtensions: ['ts', 'tsx', 'md', 'mdx'],
  transpilePackages: ['@teamflow/db', '@teamflow/shared'],
  webpack(webpackConfig) {
    webpackConfig.resolve.extensionAlias = {
      ...webpackConfig.resolve.extensionAlias,
      '.js': ['.ts', '.tsx', '.js'],
    };
    return webpackConfig;
  },
};
export default withMDX(config);
