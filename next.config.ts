import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Нативный драйвер libsql не должен попадать в клиентский/edge бандл
  serverExternalPackages: ["@libsql/client"],
};

export default nextConfig;
