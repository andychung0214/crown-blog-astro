import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve, join } from 'node:path';

const inputPath = resolve(process.cwd(), process.argv[2] || 'scripts/blog-tags.raw.tsv');
const outputDir = resolve(process.cwd(), process.argv[3] || 'content/tags');

if (!existsSync(inputPath)) {
  console.error(`[split:tags] 找不到來源檔案: ${inputPath}`);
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

function normalizeRow(row) {
  return {
    TagID: nullableText(row.TagID),
    ArticleID: nullableText(row.ArticleID),
    Name: nullableText(row.Name),
    Description: nullableText(row.Description),
    Status: toNumber(row.Status, 1),
    Sequence: toNumber(row.Sequence),
    Count: toNumber(row.Count)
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
    if (parts.length < 7) {
      continue;
    }

    const rightColumns = parts.slice(-3);
    const [status, sequence, count] = rightColumns;
    const row = {
      TagID: parts[0],
      ArticleID: parts[1] ?? '',
      Name: parts[2] ?? '',
      Description: parts.slice(3, parts.length - 3).join('\t'),
      Status: status,
      Sequence: sequence,
      Count: count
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
    console.error('[split:tags] 來源 JSON 必須是陣列格式。');
    process.exit(1);
  }

  mapped = payload.map((row) => normalizeRow(row));
} else {
  mapped = parseTabSeparatedRows(sourceText);
  if (mapped.length === 0) {
    console.error('[split:tags] 無法解析來源，請提供 JSON 陣列或 SQL 查詢結果貼上文字（Tab 分隔）。');
    process.exit(1);
  }
}

for (const tag of mapped) {
  if (!tag.TagID) {
    continue;
  }

  const filePath = join(outputDir, `${tag.TagID}.json`);
  writeFileSync(filePath, `${JSON.stringify(tag, null, 2)}\n`, 'utf8');
}

console.log(`[split:tags] 完成，已輸出 ${mapped.length} 筆標籤到 ${outputDir}`);
