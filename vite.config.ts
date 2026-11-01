import { existsSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { defineConfig, type Connect, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import mdx from '@mdx-js/rollup'
import remarkFrontmatter from 'remark-frontmatter'
import remarkMdxFrontmatter from 'remark-mdx-frontmatter'
import remarkGfm from 'remark-gfm'
import rehypeSlug from 'rehype-slug'

/** 案例資料夾內網站會讀的檔案：zh/en.mdx、meta.json、images/ 底下的圖片與影片 */
const PROJECT_FILE = /[\\/]content[\\/]projects[\\/][^\\/]+[\\/]((zh|en)\.mdx|meta\.json|images([\\/].*)?)$/
const PROJECT_DIR = /[\\/]content[\\/]projects([\\/][^\\/]+)?$/

/** 網站用不到的原始素材（簡報、PDF、影片原檔、壓縮檔、設計原始檔） */
const RAW_ASSET = /\.(pdf|pptx?|key|docx?|xlsx?|psd|ai|fig|sketch|mov|m4v|avi|mkv|zip|rar|7z)$/i

function isIgnored(file: string): boolean {
  if (/[\\/]photo([\\/]|$)/.test(file)) return true
  // Logitech-project 是獨立的 Next.js 專案，有自己的 dev server
  if (/[\\/]Logitech-project([\\/]|$)/.test(file)) return true
  if (RAW_ASSET.test(file)) return true
  // 案例資料夾最外層放的素材（例如剛拖進去的 png、原始 mp4）不監看，只監看網站真的會讀的檔案
  if (/[\\/]content[\\/]projects[\\/]/.test(file)) return !(PROJECT_FILE.test(file) || PROJECT_DIR.test(file))
  return false
}

/**
 * Windows 上複製大檔案時，檔案會暫時被鎖住（EBUSY / EPERM），檔案監看遇到就會丟錯。
 * 沒有人處理這個錯誤時整個 dev server 會當掉；這裡接住它，只印出警告，檔案複製完成後照常運作。
 */
function tolerateLockedFiles(): Plugin {
  return {
    name: 'tolerate-locked-files',
    configureServer(server) {
      server.watcher.on('error', (error) => {
        const { code, path } = error as NodeJS.ErrnoException
        server.config.logger.warn(`[watch] 暫時無法讀取${path ? ` ${path}` : '檔案'}（${code ?? error}），通常是檔案還在複製中，可忽略。`)
      })
    },
  }
}

/**
 * public/ 底下的獨立網頁（例如 npm run build:logitech 產生的 public/logitech/）：
 * 把 /logitech/xxx/ 改寫成 /logitech/xxx/index.html，否則 dev server 會把它當成網站的路由，回傳網站首頁。
 * GitHub Pages 本來就會這樣找 index.html，這裡讓本機的 dev 與 preview 也一樣。
 */
function servePageIndex(): Plugin {
  const rewrite = (dir: string, base: string): Connect.NextHandleFunction => (req, _res, next) => {
    const path = req.url?.split('?')[0]
    if (path?.startsWith(base) && path.endsWith('/') && existsSync(join(dir, path.slice(base.length), 'index.html'))) {
      req.url = `${path}index.html`
    }
    next()
  }
  return {
    name: 'serve-page-index',
    configureServer(server) {
      server.middlewares.use(rewrite(server.config.publicDir, server.config.base))
    },
    configurePreviewServer(server) {
      server.middlewares.use(rewrite(resolve(server.config.root, server.config.build.outDir), server.config.base))
    },
  }
}

export default defineConfig({
  // GitHub Pages 的網址是 /<repo 名稱>/，部署時由 BASE_PATH 指定；本機開發維持 /
  base: process.env.BASE_PATH ?? '/',
  plugins: [
    {
      enforce: 'pre',
      ...mdx({
        remarkPlugins: [remarkFrontmatter, remarkMdxFrontmatter, remarkGfm],
        rehypePlugins: [rehypeSlug],
      }),
    },
    react({ include: /\.(mdx|tsx?|jsx?)$/ }),
    tolerateLockedFiles(),
    servePageIndex(),
  ],
  server: {
    watch: { ignored: isIgnored },
  },
})
