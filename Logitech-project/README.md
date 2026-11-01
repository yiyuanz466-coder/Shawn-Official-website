# Logitech Anywhere UI

Logitech Anywhere 系列裝置（1D/2D Joystick、Barrel、Knob、Pedal、mimic joystick）的 UI 原型，用 Next.js 製作。
從 `content/projects/logitech-anywhere-ui/polar/cpg-mtx-polar-hsinchu` 整理出來，只保留打開 UI 需要的檔案。

## 開啟

```bash
npm install   # 第一次才需要
npm run dev
```

打開 http://localhost:3000

## 結構

- `src/app/page.tsx`：首頁的裝置列表
- `src/app/<裝置>/page.tsx`：各裝置的設定頁
- `src/components/`：共用元件（TopNav、Sidebar、SettingsPanel…）
- `src/constants.tsx`：圖示
- `public/`：裝置圖片

## 放上個人網站

個人網站首頁的「Logitech G512-X UI/UX 設計」卡片會打開這個專案（網址 `/logitech/`），右上角的「Back to Portfolio」會回到網站首頁。

- 在個人網站根目錄執行 `npm run build:logitech`，會把這個專案輸出成靜態網頁，放到 `public/logitech/`；改了這裡的程式後要重跑一次，網站的 dev server 才會看到。
- 推上 GitHub 後，部署流程（`npm run build`）會自動重新輸出，不需要手動處理。
- 圖片請用 `src/lib/paths.ts` 的 `asset("/xxx.png")`，網址才會帶上 `/logitech/` 前綴。

