/** @type {import('next').NextConfig} */
const backendRoot = (process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000/api")
  .replace(/\/api\/?$/, "")
  .replace(/\/+$/, "");

const nextConfig = {
  eslint: {
    ignoreDuringBuilds: true,
  },
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: `${backendRoot}/api/:path*`,
      },
      {
        source: "/static/:path*",
        destination: `${backendRoot}/static/:path*`,
      },
    ];
  },
};

export default nextConfig;
