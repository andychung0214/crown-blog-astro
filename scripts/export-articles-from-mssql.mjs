import { writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { resolve, join } from 'node:path';
import sql from 'mssql';

function must(name) {
  const value = process.env[name];
  if (!value) {
    throw new Error(`缺少環境變數 ${name}`);
  }

  return value;
}

function slugify(input) {
  return String(input ?? '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

const rawOutputPath = resolve(process.cwd(), process.argv[2] || 'scripts/blog-articles.raw.json');
const splitOutputDir = resolve(process.cwd(), process.argv[3] || 'content/articles');

const config = {
  server: must('MSSQL_SERVER'),
  database: process.env.MSSQL_DATABASE || 'CrownBlogDB',
  user: must('MSSQL_USER'),
  password: must('MSSQL_PASSWORD'),
  options: {
    encrypt: process.env.MSSQL_ENCRYPT !== 'false',
    trustServerCertificate: process.env.MSSQL_TRUST_SERVER_CERT === 'true'
  }
};

const query = `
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
ORDER BY [Sequence] DESC, [CreateDate] DESC;
`;

function normalizeRow(row) {
  return {
    Id: String(row.Id ?? ''),
    Title: row.Title ?? '',
    Category: row.Category ?? 'General',
    Description: row.Description ?? '',
    CreateDate: row.CreateDate ? new Date(row.CreateDate).toISOString() : '',
    Abstract: row.Abstract ?? '',
    URL: row.URL?.trim() || slugify(row.Title) || String(row.Id ?? ''),
    Status: Number(row.Status ?? 1),
    ModifyDate: row.ModifyDate ? new Date(row.ModifyDate).toISOString() : '',
    Sequence: Number(row.Sequence ?? 0),
    Visitors: Number(row.Visitors ?? 0),
    BannerURL: row.BannerURL ?? '',
    IconURL: row.IconURL ?? '',
    Focus: Boolean(row.Focus)
  };
}

if (!existsSync(splitOutputDir)) {
  mkdirSync(splitOutputDir, { recursive: true });
}

let pool;

try {
  pool = await sql.connect(config);
  const result = await pool.request().query(query);
  const rows = (result.recordset ?? []).map(normalizeRow);

  writeFileSync(rawOutputPath, `${JSON.stringify(rows, null, 2)}\n`, 'utf8');

  for (const article of rows) {
    if (!article.Id) {
      continue;
    }

    const articlePath = join(splitOutputDir, `${article.Id}.json`);
    writeFileSync(articlePath, `${JSON.stringify(article, null, 2)}\n`, 'utf8');
  }

  console.log(`[export:mssql] 完成，共匯出 ${rows.length} 筆資料。`);
  console.log(`[export:mssql] Raw JSON: ${rawOutputPath}`);
  console.log(`[export:mssql] 文章 JSON 目錄: ${splitOutputDir}`);
} catch (error) {
  console.error('[export:mssql] 匯出失敗。');
  console.error(error);
  process.exitCode = 1;
} finally {
  if (pool) {
    await pool.close();
  }
}
