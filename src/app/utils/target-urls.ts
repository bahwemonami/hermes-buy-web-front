/** Résolution product_url / search_url pour les cibles campagne (profil Hermès + fallbacks). */

export const FALLBACK_HERMES_ORIGIN = 'https://www.hermes.com/fr/fr';

export function normalizeHermesBase(raw: string | null | undefined): string {
  const t = (raw || '').trim();
  if (!t) return FALLBACK_HERMES_ORIGIN;
  return t.replace(/\/+$/, '');
}

export interface TargetUrlSource {
  sku: string;
  product_path?: string | null;
  product_url?: string | null;
  search_path?: string | null;
  search_url?: string | null;
}

/**
 * Primaire : concat base_url profil + chemin catalogue.
 * Fallback : URL absolues catalogue/CSV ; sinon search par SKU sur le site Hermès.
 */
export function resolveTargetUrls(
  profileBaseUrl: string | null | undefined,
  article: TargetUrlSource,
): { product_url?: string; search_url?: string } {
  const base = normalizeHermesBase(profileBaseUrl ?? undefined);
  const abs = (u: string): string | undefined => {
    const s = u.trim();
    if (!s) return undefined;
    if (/^https?:\/\//i.test(s)) return s;
    const path = s.startsWith('/') ? s : `/${s}`;
    return `${base}${path}`;
  };

  let product_url: string | undefined;
  let search_url: string | undefined;

  if (article.product_url?.trim()) {
    product_url = abs(article.product_url);
  } else if (article.product_path?.trim()) {
    product_url = abs(article.product_path);
  }

  if (article.search_url?.trim()) {
    search_url = abs(article.search_url);
  } else if (article.search_path?.trim()) {
    search_url = abs(article.search_path);
  }

  const sku = (article.sku || '').trim();
  if (!product_url && !search_url && sku) {
    search_url = `${base}/search?q=${encodeURIComponent(sku)}`;
  }

  const out: { product_url?: string; search_url?: string } = {};
  if (product_url) out.product_url = product_url;
  if (search_url) out.search_url = search_url;
  return out;
}
