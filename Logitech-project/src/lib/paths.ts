// next/link 與 router.push 會自動加上 basePath，但一般的 <img src="/..."> 不會，要自己補上
export const asset = (path: string) => `${process.env.NEXT_PUBLIC_BASE_PATH}${path}`;

/** Shawn 個人作品集的首頁 */
export const PORTFOLIO_URL = process.env.NEXT_PUBLIC_PORTFOLIO_URL!;
