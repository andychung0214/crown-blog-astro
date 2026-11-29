import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve, join } from 'node:path';

const inputPath = resolve(process.cwd(), process.argv[2] || 'scripts/blog-articles.raw.json');
const outputDir = resolve(process.cwd(), process.argv[3] || 'content/articles');

if (!existsSync(inputPath)) {
  console.error(`[split:articles] 找不到來源檔案: ${inputPath}`);
  process.exit(1);
}

const payload = JSON.parse(readFileSync(inputPath, 'utf8'));

if (!Array.isArray(payload)) {
  console.error('[split:articles] 來源 JSON 必須是陣列格式。');
  process.exit(1);
}

if (!existsSync(outputDir)) {
  mkdirSync(outputDir, { recursive: true });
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

const mapped = payload.map((row) => ({
  Id: String(row.Id ?? ''),
  Title: row.Title ?? '',
  Category: String(row.Category ?? row.category ?? '').trim() || 'General',
  Description: row.Description ?? '',
  CreateDate: row.CreateDate ?? '',
  Abstract: row.Abstract ?? '',
  URL: String(row.URL ?? '').trim() || slugify(row.Title) || String(row.Id ?? ''),
  Status: Number(row.Status ?? 1),
  ModifyDate: row.ModifyDate ?? '',
  Sequence: Number(row.Sequence ?? 0),
  Visitors: Number(row.Visitors ?? 0),
  BannerURL: row.BannerURL ?? '',
  IconURL: row.IconURL ?? '',
  Focus: Boolean(row.Focus)
}));

for (const article of mapped) {
  if (!article.Id) {
    continue;
  }

  const filePath = join(outputDir, `${article.Id}.json`);
  writeFileSync(filePath, `${JSON.stringify(article, null, 2)}\n`, 'utf8');
}

console.log(`[split:articles] 完成，已輸出 ${mapped.length} 篇文章到 ${outputDir}`);
