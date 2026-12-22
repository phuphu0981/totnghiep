import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  allowedDevOrigins: ["192.168.11.127"],
  devIndicators: false, // biểu tượng dev đè lên thẻ năm ở góc dưới trái
  cacheComponents: true,
  partialPrefetching: true,
};

export default nextConfig;
