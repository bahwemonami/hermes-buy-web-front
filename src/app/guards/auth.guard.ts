import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { environment } from '../../environments/environment';
import { AuthService } from '../core/auth.service';

export const authGuard: CanActivateFn = () => {
  if (environment.publicDemo) {
    return true;
  }
  const auth = inject(AuthService);
  const r = inject(Router);
  if (auth.isLoggedIn()) {
    return true;
  }
  return r.createUrlTree(['/login']);
};
