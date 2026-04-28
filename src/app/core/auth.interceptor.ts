import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { environment } from '../../environments/environment';
import { AuthService } from './auth.service';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const t = auth.token();
  let out = req;
  if (t && !req.url.includes('/auth/login')) {
    out = req.clone({ setHeaders: { Authorization: `Bearer ${t}` } });
  }
  return next(out).pipe(
    catchError((err: unknown) => {
      const httpErr = err instanceof HttpErrorResponse ? err : null;
      const url = out.url;
      if (
        !environment.publicDemo &&
        httpErr?.status === 401 &&
        !url.includes('/auth/login')
      ) {
        auth.logout();
      }
      return throwError(() => err);
    }),
  );
};
