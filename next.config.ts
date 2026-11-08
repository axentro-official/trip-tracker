import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* تعطيل مؤشر بيئة التطوير حتى لا يغطي أزرار الواجهة */
  devIndicators: false,
  typescript: {
    ignoreBuildErrors: true,
  },
  reactStrictMode: false,
};

export default nextConfig;
