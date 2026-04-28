import { HttpEvent, HttpInterceptorFn, HttpResponse } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { environment } from '../../environments/environment';
import {
  demoCampaigns,
  demoDashboardEvents,
  demoEventsList,
  demoHermesEdit,
  demoMailEdit,
  demoMailRows,
  demoMetricsSummary,
  demoPaymentFallback,
  demoProfilesHermes,
  demoProxyEdit,
  demoProxyRows,
  demoSettingsGlobal,
  demoWorkerLogs,
} from './demo-api.fixtures';

function parseReqUrl(url: string): { pathname: string; searchParams: URLSearchParams } {
  try {
    const u = url.includes('http') ? new URL(url) : new URL(url, 'https://_/');
    return { pathname: u.pathname, searchParams: u.searchParams };
  } catch {
    return { pathname: '/api/', searchParams: new URLSearchParams() };
  }
}

function ok<T>(body: T): Observable<HttpEvent<T>> {
  return of(new HttpResponse({ body, status: 200, statusText: 'OK' }));
}

function rndId(): string {
  return typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID()
    : `demo-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function bulkLinesCount(body: unknown): number {
  if (typeof body !== 'object' || body === null || !('lines' in body)) return 3;
  const lines = (body as { lines: unknown }).lines;
  return Array.isArray(lines) ? lines.length : 0;
}

/**
 * Réponses JSON factices si `environment.publicDemo` (build demo / Netlify), sans backend.
 */
export const demoApiInterceptor: HttpInterceptorFn = (req, next): Observable<HttpEvent<unknown>> => {
  if (!environment.publicDemo || req.method === 'HEAD') {
    return next(req);
  }

  const { pathname, searchParams } = parseReqUrl(req.url);
  const apiNorm = environment.apiBase.replace(/\/$/, '');
  const onApiMount = pathname === apiNorm || pathname.startsWith(`${apiNorm}/`);
  if (!onApiMount) {
    return next(req);
  }

  const relRaw = pathname.length <= apiNorm.length ? '/' : pathname.slice(apiNorm.length);
  const rel = relRaw.replace(/\/?$/, '/') === '' ? '/' : relRaw.replace(/\/+$/, '') || '/';
  const method = req.method.toUpperCase();

  /* Mutations rapides pour tout ne pas erreur réseau. */
  if (method !== 'GET') {
    if (rel.startsWith('/events')) {
      if (method === 'DELETE') return ok({ deleted: 0 });
      return ok({ ok: true });
    }

    if (method === 'POST' && rel === '/campaigns')
      return ok<{ id: string }>({ id: rndId() });

    const postCamp = /^\/campaigns\/([^/]+)\/(start|launch-now)$/u.exec(rel);
    if (method === 'POST' && postCamp)
      return ok({});

    if (method === 'POST' && /^\/campaigns\/([^/]+)\/stop$/u.test(rel))
      return ok({ status: 'paused' });

    if (method === 'DELETE' && /^\/campaigns\/[^/]+$/.test(rel))
      return ok({});

    if (method === 'PUT' && rel === '/settings/global')
      return ok(demoSettingsGlobal());

    if (method === 'POST' && rel === '/profiles/hermes/bulk') {
      const n = bulkLinesCount(req.body);
      const capped = Math.max(n || 3, 1);
      return ok<{ created: number; skipped: number; errors: string[] }>({
        created: Math.min(capped, 5),
        skipped: Math.max(0, capped - 5),
        errors: [],
      });
    }

    if (rel.startsWith('/profiles/')) {
      if (method === 'DELETE') return ok({});
      const postSimple =
        method === 'POST' && /^\/profiles\/(?:hermes|mail|proxy|payment-fallback)$/u.test(rel);
      return ok(postSimple ? { id: rndId() } : { ok: true });
    }

    /* Autres mutations API : succès générique JSON. */
    return ok({ ok: true });
  }

  /* GET */
  switch (rel) {
    case '/metrics/summary':
      return ok(demoMetricsSummary());
    case '/campaigns':
      return ok(demoCampaigns());
    case '/profiles/hermes':
      return ok(demoProfilesHermes());
    case '/profiles/mail':
      return ok(demoMailRows());
    case '/profiles/proxy':
      return ok(demoProxyRows());
    case '/profiles/payment-fallback':
      return ok(demoPaymentFallback());
    case '/settings/global':
      return ok(demoSettingsGlobal());
    default:
      break;
  }

  if (rel.startsWith('/events')) {
    const limit = Math.min(Number(searchParams.get('limit')) || 400, 500);
    const campaignId = searchParams.get('campaign_id');
    if (campaignId != null && campaignId !== '')
      return ok(demoDashboardEvents());
    return ok(demoEventsList(limit));
  }

  let m = /^\/campaigns\/([^/]+)\/worker-logs$/.exec(rel);
  if (m) return ok(demoWorkerLogs(decodeURIComponent(m[1]!)));

  m = /^\/profiles\/hermes\/([^/]+)\/edit$/.exec(rel);
  if (m) return ok(demoHermesEdit(decodeURIComponent(m[1]!)));

  m = /^\/profiles\/mail\/([^/]+)\/edit$/.exec(rel);
  if (m) return ok(demoMailEdit(decodeURIComponent(m[1]!)));

  m = /^\/profiles\/proxy\/([^/]+)\/edit$/.exec(rel);
  if (m) return ok(demoProxyEdit(decodeURIComponent(m[1]!)));

  return ok({});
};
