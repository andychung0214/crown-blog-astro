import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

export interface BlogArticle {
  Id: string;
  Title: string;
  Description: string;
  CreateDate: string;
  Abstract: string;
  URL: string;
  Category: string;
  Status: number;
  ModifyDate: string;
  Sequence: number;
  Visitors: number;
  BannerURL: string;
  IconURL: string;
  Focus: boolean;
}

const articlesDir = join(process.cwd(), 'content', 'articles');

function toNumber(value: unknown, fallback = 0): number {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : fallback;
  }

  if (typeof value === 'string' && value.trim()) {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : fallback;
  }

  return fallback;
}

function toBoolean(value: unknown): boolean {
  if (typeof value === 'boolean') {
    return value;
  }

  if (typeof value === 'number') {
    return value !== 0;
  }

  if (typeof value === 'string') {
    const normalized = value.trim().toLowerCase();
    return normalized === 'true' || normalized === '1' || normalized === 'y';
  }

  return false;
}

function normalizeArticle(raw: Partial<BlogArticle>): BlogArticle {
  const categoryValue = typeof raw.Category === 'string' ? raw.Category.trim() : '';

  return {
    Id: String(raw.Id ?? ''),
    Title: String(raw.Title ?? ''),
    Description: String(raw.Description ?? ''),
    CreateDate: String(raw.CreateDate ?? ''),
    Abstract: String(raw.Abstract ?? ''),
    URL: String(raw.URL ?? '').trim(),
    Category: categoryValue || 'General',
    Status: toNumber(raw.Status),
    ModifyDate: String(raw.ModifyDate ?? ''),
    Sequence: toNumber(raw.Sequence),
    Visitors: toNumber(raw.Visitors),
    BannerURL: String(raw.BannerURL ?? ''),
    IconURL: String(raw.IconURL ?? ''),
    Focus: toBoolean(raw.Focus)
  };
}

export function getAllArticles(): BlogArticle[] {
  const articleFiles = readdirSync(articlesDir)
    .filter((fileName) => fileName.endsWith('.json'))
    .sort((a, b) => a.localeCompare(b));

  const articles = articleFiles.map((fileName) => {
    const filePath = join(articlesDir, fileName);
    const raw = JSON.parse(readFileSync(filePath, 'utf8')) as Partial<BlogArticle>;
    return normalizeArticle(raw);
  });

  return articles
    .filter((article) => article.Status === 1)
    .sort((a, b) => {
      const seqDiff = b.Sequence - a.Sequence;
      if (seqDiff !== 0) {
        return seqDiff;
      }

      const dateA = new Date(a.CreateDate).getTime();
      const dateB = new Date(b.CreateDate).getTime();
      return dateB - dateA;
    });
}

export function getArticleById(id: string): BlogArticle | undefined {
  return getAllArticles().find((article) => article.Id === id);
}

function fallbackSlug(article: BlogArticle): string {
  return article.Id;
}

export function getArticleSlug(article: BlogArticle): string {
  if (article.URL) {
    return article.URL;
  }

  return fallbackSlug(article);
}

export function getArticleBySlug(slug: string): BlogArticle | undefined {
  return getAllArticles().find((article) => getArticleSlug(article) === slug);
}

export function getAllCategories(): string[] {
  return Array.from(new Set(getAllArticles().map((article) => article.Category))).sort((a, b) => a.localeCompare(b));
}
