/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  eslint: { ignoreDuringBuilds: true },
  // @remotion/bundler and @remotion/renderer ship native binaries (esbuild/rspack/chromium)
  // that must run in Node, not get bundled by webpack — only used inside the
  // /api/render route handler, which always runs server-side.
  experimental: {
    serverComponentsExternalPackages: ['@remotion/bundler', '@remotion/renderer', 'esbuild', '@rspack/binding'],
  },
};

export default nextConfig;
