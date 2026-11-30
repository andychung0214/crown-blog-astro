# crown-blog-astro

以 Astro 建立的 Crown Blog 靜態站版本，頁面結構與視覺樣式參考既有 crown-blog。

## 技術組合

- Astro（站點與路由）
- JSON 檔案（每篇文章一個檔案）
- Sveltia CMS（隨見即所得編輯）
- MSSQL 直接匯出腳本（可直接轉 JSON）

## 專案結構

- content/articles/*.json：文章資料，一篇一檔。
- content/tags/*.json：文章標籤對應，一筆一檔。
- public/admin/index.html：Sveltia CMS 入口。
- public/admin/config.yml：Sveltia CMS 設定。
- scripts/split-articles.mjs：將 SQL 匯出 JSON 陣列切成單篇 JSON。
- scripts/split-tags.mjs：將 BlogTag SQL 結果切成單筆 JSON。
- scripts/export-articles-from-mssql.mjs：直接讀 MSSQL 並輸出 JSON。

## 安裝與啟動

npm install
npm run dev

- 網站首頁：http://localhost:4321/
- CMS（開發模式請用完整路徑）：http://localhost:4321/admin/index.html

## 目前功能

- 文章路由使用 URL 欄位：/articles/{URL}
- 首頁具備前端分頁（每頁 4 筆）
- 首頁具備關鍵字搜尋（Title + Abstract）
- 首頁具備分類篩選（Category）

## 從 SQL 資料轉成 JSON 文章檔

SQL 查詢：

```sql
SELECT TOP (1000) [Id]
      ,[Title]
      ,[Description]
      ,[CreateDate]
      ,[Abstract]
      ,[URL]
      ,[Status]
      ,[ModifyDate]
      ,[Sequence]
      ,[Visitors]
      ,[BannerURL]
      ,[IconURL]
      ,[Focus]
  FROM [CrownBlogDB].[dbo].[BlogArticle]
```

### 建議流程

1. 在 SQL 工具中執行查詢，來源可用：
   - JSON 陣列（例如 scripts/blog-articles.raw.json）
   - 查詢結果貼上文字（Tab 分隔欄位）
2. 執行：

npm run split:articles -- scripts/blog-articles.raw.json content/articles

3. 產生結果：content/articles/{Id}.json（每筆一檔）。

## 從 SQL BlogTag 轉成 JSON 標籤檔

SQL 查詢：

```sql
SELECT TOP (1000) [TagID]
      ,[ArticleID]
      ,[Name]
      ,[Description]
      ,[Status]
      ,[Sequence]
      ,[Count]
  FROM [CrownBlogDB].[dbo].[BlogTag]
```

執行：

npm run split:tags -- scripts/blog-tags.raw.tsv content/tags

產生結果：content/tags/{TagID}.json。

## 從 MSSQL 直接匯出 JSON

設定環境變數：

- MSSQL_SERVER
- MSSQL_USER
- MSSQL_PASSWORD
- MSSQL_DATABASE（可選，預設 CrownBlogDB）
- MSSQL_ENCRYPT（可選，預設 true）
- MSSQL_TRUST_SERVER_CERT（可選，預設 false）

執行匯出：

npm run export:mssql -- scripts/blog-articles.raw.json content/articles

## Sveltia CMS 設定重點

public/admin/config.yml 目前使用 GitHub backend：

backend.name = github
backend.repo = andychung0214/crown-admin-astro

## 注意事項

- 目前環境 Node.js v20 無法使用最新 create-astro@5 初始化，因此本專案採手動骨架；執行與建構不受影響。
- Description 欄位內容會直接以 HTML 輸出，請確認來源內容可信任。
