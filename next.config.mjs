/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  experimental: {
    typedRoutes: true
  },
  devIndicators: {
    buildActivity: false
  }
};

export default nextConfig;