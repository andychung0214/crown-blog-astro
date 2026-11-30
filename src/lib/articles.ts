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
let cachedArticles: BlogArticle[] | undefined;
let cachedSlugById: Map<string, string> | undefined;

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

function loadAllArticles(): BlogArticle[] {
  if (cachedArticles) {
    return cachedArticles;
  }

  const articleFiles = readdirSync(articlesDir)
    .filter((fileName) => fileName.endsWith('.json'))
    .sort((a, b) => a.localeCompare(b));

  const articles = articleFiles.map((fileName) => {
    const filePath = join(articlesDir, fileName);
    const raw = JSON.parse(readFileSync(filePath, 'utf8')) as Partial<BlogArticle>;
    return normalizeArticle(raw);
  });

  cachedArticles = articles.sort((a, b) => {
    const seqDiff = b.Sequence - a.Sequence;
    if (seqDiff !== 0) {
      return seqDiff;
    }

    const dateA = new Date(a.CreateDate).getTime();
    const dateB = new Date(b.CreateDate).getTime();
    return dateB - dateA;
  });

  return cachedArticles;
}

export function getAllArticles(): BlogArticle[] {
  return loadAllArticles().filter((article) => article.Status === 1);
}

export function getAllArticlesIncludingDrafts(): BlogArticle[] {
  return loadAllArticles();
}

export function getArticleById(id: string): BlogArticle | undefined {
  return loadAllArticles().find((article) => article.Id === id);
}

function fallbackSlug(article: BlogArticle): string {
  return article.Id;
}

function getSlugByIdMap(): Map<string, string> {
  if (cachedSlugById) {
    return cachedSlugById;
  }

  const articles = loadAllArticles();
  const candidateCount = new Map<string, number>();

  for (const article of articles) {
    if (!isUsableLocalSlug(article.URL)) {
      continue;
    }

    const slug = article.URL.trim();
    candidateCount.set(slug, (candidateCount.get(slug) ?? 0) + 1);
  }

  const map = new Map<string, string>();
  for (const article of articles) {
    const slug = article.URL.trim();
    if (isUsableLocalSlug(slug) && candidateCount.get(slug) === 1) {
      map.set(article.Id, slug);
      continue;
    }

    map.set(article.Id, fallbackSlug(article));
  }

  cachedSlugById = map;
  return map;
}

function isUsableLocalSlug(value: string): boolean {
  const slug = value.trim();
  if (!slug) {
    return false;
  }

  if (/^[a-z][a-z0-9+.-]*:\/\//i.test(slug)) {
    return false;
  }

  if (slug.includes('/') || slug.includes('?') || slug.includes('#')) {
    return false;
  }

  return true;
}

export function getArticleSlug(article: BlogArticle): string {
  return getSlugByIdMap().get(article.Id) ?? fallbackSlug(article);
}

export function getArticleBySlug(slug: string): BlogArticle | undefined {
  const slugById = getSlugByIdMap();
  return loadAllArticles().find((article) => slugById.get(article.Id) === slug);
}

export function getAllCategories(): string[] {
  return Array.from(new Set(getAllArticles().map((article) => article.Category))).sort((a, b) => a.localeCompare(b));
}
