import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve, join } from 'node:path';

const inputPath = resolve(process.cwd(), process.argv[2] || 'scripts/blog-articles.raw.json');
const outputDir = resolve(process.cwd(), process.argv[3] || 'content/articles');

if (!existsSync(inputPath)) {
  console.error(`[split:articles] 找不到來源檔案: ${inputPath}`);
  process.exit(1);
}

if (!existsSync(outputDir)) {
  mkdirSync(outputDir, { recursive: true });
}

function nullableText(value) {
  const text = String(value ?? '').trim();
  return text.toUpperCase() === 'NULL' ? '' : text;
}

function toNumber(value, fallback = 0) {
  const text = nullableText(value);

  if (!text) {
    return fallback;
  }

  const parsed = Number(text);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function toBoolean(value) {
  const text = nullableText(value).toLowerCase();
  return text === '1' || text === 'true' || text === 'y';
}

function normalizeRow(row) {
  return {
    Id: nullableText(row.Id),
    Title: row.Title ?? '',
    Category: nullableText(row.Category ?? row.category) || 'General',
    Description: row.Description ?? '',
    CreateDate: nullableText(row.CreateDate),
    Abstract: row.Abstract ?? '',
    URL: nullableText(row.URL),
    Status: toNumber(row.Status, 1),
    ModifyDate: nullableText(row.ModifyDate),
    Sequence: toNumber(row.Sequence),
    Visitors: toNumber(row.Visitors),
    BannerURL: nullableText(row.BannerURL),
    IconURL: nullableText(row.IconURL),
    Focus: toBoolean(row.Focus)
  };
}

function parseTabSeparatedRows(inputText) {
  const lines = inputText
    .split(/\r?\n/)
    .map((line) => line.replace(/\r$/, ''))
    .filter((line) => line.length > 0);

  if (lines.length < 2) {
    return [];
  }

  const rows = [];

  for (const line of lines.slice(1)) {
    const parts = line.split('\t');
    if (parts.length < 13) {
      continue;
    }

    const rightColumns = parts.slice(-10);
    const [createDate, abstract, url, status, modifyDate, sequence, visitors, bannerURL, iconURL, focus] = rightColumns;
    const row = {
      Id: parts[0],
      Title: parts[1] ?? '',
      Description: parts.slice(2, parts.length - 10).join('\t'),
      CreateDate: createDate,
      Abstract: abstract,
      URL: url,
      Status: status,
      ModifyDate: modifyDate,
      Sequence: sequence,
      Visitors: visitors,
      BannerURL: bannerURL,
      IconURL: iconURL,
      Focus: focus
    };

    rows.push(normalizeRow(row));
  }

  return rows;
}

const sourceText = readFileSync(inputPath, 'utf8');
const trimmedSource = sourceText.trimStart();

let mapped = [];

if (trimmedSource.startsWith('[')) {
  const payload = JSON.parse(sourceText);

  if (!Array.isArray(payload)) {
    console.error('[split:articles] 來源 JSON 必須是陣列格式。');
    process.exit(1);
  }

  mapped = payload.map((row) => normalizeRow(row));
} else {
  mapped = parseTabSeparatedRows(sourceText);
  if (mapped.length === 0) {
    console.error('[split:articles] 無法解析來源，請提供 JSON 陣列或 SQL 查詢結果貼上文字（Tab 分隔）。');
    process.exit(1);
  }
}

for (const article of mapped) {
  if (!article.Id) {
    continue;
  }

  const filePath = join(outputDir, `${article.Id}.json`);
  writeFileSync(filePath, `${JSON.stringify(article, null, 2)}\n`, 'utf8');
}

console.log(`[split:articles] 完成，已輸出 ${mapped.length} 篇文章到 ${outputDir}`);
