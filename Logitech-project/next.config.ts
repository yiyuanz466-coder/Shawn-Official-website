import type { NextConfig } from "next";

// 部署時由個人網站的 scripts/build-logitech.ts 指定：放在網站的 /logitech/ 底下，並告訴它主頁在哪裡
const basePath = process.env.NEXT_BASE_PATH ?? "";
const portfolioUrl = process.env.PORTFOLIO_URL ?? "http://localhost:5173/";

const nextConfig: NextConfig = {
  // 這個資料夾放在個人網站裡面，上層也有 package-lock.json；指定根目錄，避免 Next.js 誤判
  outputFileTracingRoot: __dirname,
  // 輸出成靜態網頁（out/），才能跟個人網站一起放上 GitHub Pages
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
  basePath,
  env: {
    NEXT_PUBLIC_BASE_PATH: basePath,
    NEXT_PUBLIC_PORTFOLIO_URL: portfolioUrl,
  },
};

export default nextConfig;
