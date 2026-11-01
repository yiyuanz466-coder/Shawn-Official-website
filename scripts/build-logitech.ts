/**
 * 把 Logitech-project（獨立的 Next.js 專案）輸出成靜態網頁，放進 public/logitech/。
 * vite 會把 public/ 原封不動帶進網站，所以網站的 /logitech/ 就是這個專案；
 * 它的「Back to Portfolio」按鈕則指回網站首頁。
 */
import { execSync } from 'node:child_process'
import { cpSync, existsSync, rmSync } from 'node:fs'
import { join, resolve } from 'node:path'

const root = resolve(import.meta.dirname, '..')
const project = join(root, 'Logitech-project')
const target = join(root, 'public', 'logitech')
// 與 vite.config.ts 相同：GitHub Pages 部署時是 /<repo 名稱>/，本機是 /
const base = process.env.BASE_PATH ?? '/'

if (!existsSync(join(project, 'node_modules'))) execSync('npm ci', { cwd: project, stdio: 'inherit' })
execSync('npm run build', {
  cwd: project,
  stdio: 'inherit',
  env: { ...process.env, NEXT_BASE_PATH: `${base}logitech`, PORTFOLIO_URL: base },
})

rmSync(target, { recursive: true, force: true })
cpSync(join(project, 'out'), target, { recursive: true })
console.log(`✓ Logitech-project 已輸出到 public/logitech/（網址 ${base}logitech/）`)
