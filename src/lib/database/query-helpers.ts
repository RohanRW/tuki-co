/**
 * DB-agnostic search/filter helpers (avoids provider-specific `mode: 'insensitive'`).
 */

export function normalizeSearchTerm(term: string | null | undefined): string {
  return (term ?? '').trim().toLowerCase();
}

export function matchesSearch(
  needle: string,
  ...haystacks: (string | null | undefined)[]
): boolean {
  if (!needle) return true;
  const q = needle.toLowerCase();
  return haystacks.some((h) => (h ?? '').toLowerCase().includes(q));
}

export function buildOptionKey(size?: string | null, colorName?: string | null): string {
  const s = (size ?? '').trim();
  const c = (colorName ?? '').trim();
  if (!s && !c) return 'default';
  const parts: string[] = [];
  if (s) parts.push(`size=${s.toLowerCase()}`);
  if (c) parts.push(`color=${c.toLowerCase()}`);
  return parts.join('|');
}
