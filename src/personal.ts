import type { Entry } from './directory';

export const personalKey = 'personal-links-v1';

export function parsePersonal(text: string): Entry[] {
  const rows: unknown = JSON.parse(text);
  if (!Array.isArray(rows) || !rows.length) throw new Error('Empty list');
  const links = new Map<string, Entry>();
  for (const row of rows) {
    if (typeof row?.title !== 'string' || !row.title.trim() || typeof row.href !== 'string') {
      throw new Error('Invalid link');
    }
    const url = new URL(row.href);
    if (url.protocol !== 'https:' || url.username || url.password) throw new Error('Invalid URL');
    links.set(url.href, {
      href: url.href, title: row.title.trim(), group: 'Personal',
      description: typeof row.description === 'string' ? row.description : url.hostname,
    });
  }
  return [...links.values()];
}

export function loadPersonal(): Entry[] {
  try {
    const saved = localStorage.getItem(personalKey);
    return saved ? parsePersonal(saved) : [];
  } catch {
    return [];
  }
}
