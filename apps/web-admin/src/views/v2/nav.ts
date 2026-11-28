import type { RouteLocationRaw } from 'vue-router';
export function demoTo(
  section = 'dashboard',
  elderId?: string,
  entryId?: string,
  query?: Record<string, string>,
): RouteLocationRaw {
  return { name: 'v2-demo', params: { section, elderId: elderId || '', entryId: entryId || '' }, query };
}
