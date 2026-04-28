import { HttpErrorResponse } from '@angular/common/http';

/** Message utilisateur lisible pour une erreur HTTP Angular / réseau. */
export function apiErrorMessage(err: unknown): string {
  if (err instanceof HttpErrorResponse) {
    if (err.status === 401) {
      return 'Session expirée ou non autorisée.';
    }
    if (err.status === 403) {
      return 'Accès refusé.';
    }
    if (err.status === 0) {
      return 'Impossible de joindre l’API (réseau ou serveur arrêté). Vérifiez que le backend tourne et le proxy Angular.';
    }
    const body = err.error;
    if (body && typeof body === 'object' && 'detail' in body && typeof (body as { detail: unknown }).detail === 'string') {
      return (body as { detail: string }).detail;
    }
    return err.message || `Erreur HTTP ${err.status}`;
  }
  return 'Une erreur est survenue lors du chargement.';
}
