import { getCategoryLabel } from './product';

// Categories Overhaul (Frontend + Node.js API):
// - Delete: "ملابس حريمي" (women-s-clothing)
// - Rename "أحذية أطفال" -> "ألعاب أطفال" (kids-shoes)
// - Rename "تكنولوجيا وتقنية" -> "إلكترونيات" (electronics-technology)
// - Rename "جمال وعناية" -> "مستلزمات العناية بالبشرة" (beauty-fragrance)
// - Add / ensure category: "ساعات ونظارات AI" (ai-watches-glasses / watches-glasses)
const DELETED_SLUGS = new Set(['women-s-clothing', 'womens-clothing']);
const DELETED_AR_NAMES = new Set(['ملابس حريمي']);

const RENAMES_BY_SLUG = {
  'kids-shoes': {
    ar: 'ألعاب أطفال',
    en: "Kids' Toys",
    de: 'Kinderspielzeug',
    fr: 'Jouets pour enfants',
    es: 'Juguetes infantiles',
  },
  'electronics-technology': {
    ar: 'إلكترونيات',
    en: 'Electronics',
    de: 'Elektronik',
    fr: 'Électronique',
    es: 'Electrónica',
  },
  'beauty-fragrance': {
    ar: 'مستلزمات العناية بالبشرة',
    en: 'Skincare Essentials',
    de: 'Hautpflege',
    fr: 'Soins de la peau',
    es: 'Cuidado de la piel',
  },
  'watches-glasses': {
    ar: 'ساعات ونظارات AI',
    en: 'AI Watches & Glasses',
    de: 'KI-Uhren & Brillen',
    fr: 'Montres & Lunettes IA',
    es: 'Relojes y Gafas IA',
  },
  'ai-watches-glasses': {
    ar: 'ساعات ونظارات AI',
    en: 'AI Watches & Glasses',
    de: 'KI-Uhren & Brillen',
    fr: 'Montres & Lunettes IA',
    es: 'Relojes y Gafas IA',
  },
};

const RENAMES_BY_AR = {
  'أحذية أطفال': RENAMES_BY_SLUG['kids-shoes'],
  'تكنولوجيا وتقنية': RENAMES_BY_SLUG['electronics-technology'],
  'جمال وعناية': RENAMES_BY_SLUG['beauty-fragrance'],
  'ساعات ونظارات': RENAMES_BY_SLUG['ai-watches-glasses'],
};

const AI_WATCHES_FALLBACK = {
  id: 9999,
  slug: 'ai-watches-glasses',
  parent_id: null,
  sort_order: 55,
  isActive: true,
  is_active: true,
  productCount: 0,
  name: RENAMES_BY_SLUG['ai-watches-glasses'],
};

export function isDeletedCategory(cat) {
  if (!cat) return true;
  const slug = String(cat.slug || '').trim().toLowerCase();
  const ar = typeof cat.name === 'object' ? String(cat.name?.ar || '').trim() : '';
  return DELETED_SLUGS.has(slug) || DELETED_AR_NAMES.has(ar);
}

export function normalizeCategories(categories) {
  const list = Array.isArray(categories) ? categories : [];
  const out = [];
  let hasAiWatches = false;

  for (const raw of list) {
    if (isDeletedCategory(raw)) continue;
    const slug = String(raw.slug || '').trim().toLowerCase();
    const ar = typeof raw.name === 'object' ? String(raw.name?.ar || '').trim() : '';
    const renamed = RENAMES_BY_SLUG[slug] || RENAMES_BY_AR[ar] || null;
    const baseName = raw.name && typeof raw.name === 'object' ? raw.name : { en: String(raw.name || '') };
    const next = renamed ? { ...raw, name: { ...baseName, ...renamed } } : raw;

    if (
      slug === 'ai-watches-glasses' ||
      slug === 'watches-glasses' ||
      next.name?.ar === 'ساعات ونظارات AI'
    ) {
      hasAiWatches = true;
    }
    out.push(next);
  }

  if (!hasAiWatches) {
    out.push(AI_WATCHES_FALLBACK);
  }
  return out;
}

const byOrder = (a, b) =>
  (a.sort_order ?? 0) - (b.sort_order ?? 0) || getCategoryLabel(a).localeCompare(getCategoryLabel(b));

// Top-level categories (sorted), each with its sorted `children`.
// Sub-categories whose parent no longer exists are listed as top-level.
export function categoryTree(categories) {
  const list = normalizeCategories(categories);
  const ids = new Set(list.map((c) => c.id));
  const roots = list.filter((c) => c.parent_id == null || !ids.has(c.parent_id)).sort(byOrder);
  return roots.map((root) => ({
    ...root,
    children: list.filter((c) => c.parent_id != null && c.parent_id === root.id).sort(byOrder),
  }));
}

// Select options: each top-level category followed by its sub-categories ("— Name")
export function categoryOptions(categories) {
  return categoryTree(categories).flatMap((root) => [
    { value: root.slug, label: getCategoryLabel(root) },
    ...root.children.map((child) => ({ value: child.slug, label: `— ${getCategoryLabel(child)}` })),
  ]);
}
