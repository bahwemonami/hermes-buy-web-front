import { ApplicationConfig, provideZoneChangeDetection } from '@angular/core';
import { provideRouter, withViewTransitions } from '@angular/router';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideAnimations } from '@angular/platform-browser/animations';
import { provideEchartsCore } from 'ngx-echarts';

import { routes } from './app.routes';
import { authInterceptor } from './core/auth.interceptor';
import { demoApiInterceptor } from './core/demo-api.interceptor';
import { echarts } from './echarts-register';
import { environment } from '../environments/environment';

export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }),
    ...(environment.publicDemo
      ? [provideRouter(routes)]
      : [provideRouter(routes, withViewTransitions())]),
    provideHttpClient(withInterceptors([demoApiInterceptor, authInterceptor])),
    provideAnimations(),
    provideEchartsCore({ echarts }),
  ],
};
