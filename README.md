# Crown Blog Astro

以 Astro 建立的 Crown Blog 靜態站，內容來源為 JSON 檔案，可透過 Sveltia CMS 編輯，也支援從 MSSQL 匯出資料。

## 目錄

- [功能特色](#功能特色)
- [技術棧](#技術棧)
- [專案結構](#專案結構)
- [快速開始](#快速開始)
- [NPM Scripts](#npm-scripts)
- [內容資料格式](#內容資料格式)
- [內容管理（Sveltia CMS）](#內容管理sveltia-cms)
- [資料匯入流程（SQL / MSSQL）](#資料匯入流程sql--mssql)
- [部署到 NAS](#部署到-nas)
- [路由與網址規則](#路由與網址規則)
- [注意事項](#注意事項)

## 功能特色

- 文章列表首頁（Hero 區、精選輪播、文章卡片）
- 前端分頁（每頁 4 筆）
- 關鍵字搜尋（Title / Abstract / Tags）
- Tag 分類篩選
- 依年月分組的文章彙整（Archive）
- 文章詳情頁 `/articles/[slug]`
- 上一篇 / 下一篇導覽
- Sveltia CMS 後台（GitHub Backend）
- MSSQL 文章匯出與 JSON 切檔腳本

## 技術棧

- [Astro 4](https://astro.build/)（頁面與靜態建置）
- TypeScript（型別定義）
- JSON 檔案作為內容來源（非資料庫直連上站）
- Sveltia CMS（內容編輯）
- `mssql`（資料匯出腳本）

## 專案結構

```text
.
├─ content/
│  ├─ articles/              # 文章 JSON（每篇一檔）
│  └─ tags/                  # Tag JSON（每筆一檔）
├─ public/
│  ├─ admin/
│  │  ├─ index.html          # Sveltia CMS 入口
│  │  └─ config.yml          # CMS 設定
│  └─ assets/                # 靜態資源
├─ scripts/
│  ├─ split-articles.mjs     # SQL 結果/JSON 陣列 -> 文章單檔 JSON
│  ├─ split-tags.mjs         # SQL 結果/JSON 陣列 -> Tag 單檔 JSON
│  └─ export-articles-from-mssql.mjs # MSSQL 匯出文章並切檔
├─ src/
│  ├─ components/            # Header / Footer
│  ├─ layouts/               # BaseLayout
│  ├─ lib/articles.ts        # 文章與 Tag 載入/正規化/聚合邏輯
│  └─ pages/
│     ├─ index.astro         # 首頁
│     └─ articles/[slug].astro
├─ astro.config.mjs
└─ deploy-nas.ps1            # 本機部署腳本（Build + Robocopy）
```

## 快速開始

### 需求

- Node.js 20+
- npm

### 安裝與啟動

```bash
npm install
npm run dev
```

- 前台首頁：http://localhost:4321/
- CMS 後台：http://localhost:4321/admin/index.html

## NPM Scripts

```bash
npm run dev            # 本機開發
npm run build          # 建置靜態站到 dist/
npm run preview        # 預覽建置結果
npm run check          # Astro 型別與檢查
npm run split:articles # 拆分文章資料
npm run split:tags     # 拆分 Tag 資料
npm run export:mssql   # 從 MSSQL 匯出文章
```

## 內容資料格式

### 文章（`content/articles/*.json`）

```json
{
  "Id": "GUID",
  "Title": "文章標題",
  "Category": "General",
  "Description": "<p>HTML content</p>",
  "CreateDate": "2022-12-16 09:31:14.750",
  "Abstract": "摘要",
  "URL": "my-slug",
  "Status": 1,
  "ModifyDate": "2022-12-16 09:31:14.750",
  "Sequence": 100,
  "Visitors": 123,
  "BannerURL": "/assets/img/uploads/banner.jpg",
  "IconURL": "/assets/img/uploads/icon.jpg",
  "Focus": true
}
```

### Tag（`content/tags/*.json`）

```json
{
  "TagID": "GUID",
  "ArticleID": "Article GUID",
  "Name": "Travel",
  "Description": "",
  "Status": 1,
  "Sequence": 0,
  "Count": 0
}
```

## 內容管理（Sveltia CMS）

- 入口：[public/admin/index.html](./public/admin/index.html)
- 設定：[public/admin/config.yml](./public/admin/config.yml)
- 目前 backend 設定：
  - `backend.name: github`
  - `backend.repo: andychung0214/crown-admin-astro`
- 上傳圖片預設位置：
  - `media_folder: public/assets/img/uploads`
  - `public_folder: /assets/img/uploads`

## 資料匯入流程（SQL / MSSQL）

### 1) SQL 結果拆檔（文章）

來源支援：
- JSON 陣列
- SQL 查詢貼上文字（Tab 分隔）

```bash
npm run split:articles -- scripts/blog-articles.raw.json content/articles
```

### 2) SQL 結果拆檔（Tag）

```bash
npm run split:tags -- scripts/blog-tags.raw.tsv content/tags
```

### 3) 直接由 MSSQL 匯出文章

先設定環境變數：

- `MSSQL_SERVER`（必要）
- `MSSQL_USER`（必要）
- `MSSQL_PASSWORD`（必要）
- `MSSQL_DATABASE`（可選，預設 `CrownBlogDB`）
- `MSSQL_ENCRYPT`（可選，預設 `true`）
- `MSSQL_TRUST_SERVER_CERT`（可選，預設 `false`）

執行：

```bash
npm run export:mssql -- scripts/blog-articles.raw.json content/articles
```

## 部署到 NAS

本專案提供 [deploy-nas.ps1](./deploy-nas.ps1)：

1. 執行 `npm run build`
2. 檢查 `dist/index.html` 存在
3. 以 `robocopy` 同步 `dist/` 到 `Z:\crown-blog`

執行（PowerShell）：

```powershell
.\deploy-nas.ps1
```

## 路由與網址規則

- 首頁：`/`
- 文章頁：`/articles/[slug]`
- `slug` 優先採用文章 `URL` 欄位，若不合法或重複則回退為 `Id`
- `astro.config.mjs` 已設定：
  - `site: http://localhost:4321`
  - `base: /crown-blog-astro/`

## 注意事項

- `Description` 欄位會以 HTML 直接渲染（`set:html`），請確保內容來源可信。
- 本站僅渲染 `Status = 1` 文章；草稿可存在資料檔但不顯示於公開列表。
- `Focus = true` 文章會進入首頁輪播區塊。
- 若調整 `base`，請同步確認部署路徑與資源引用。
