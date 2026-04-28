import { Routes } from '@angular/router';
import { authGuard } from './guards/auth.guard';

export const routes: Routes = [
  { path: 'login', loadComponent: () => import('./pages/login/login.component').then((m) => m.LoginComponent) },
  {
    path: 'app',
    loadComponent: () => import('./pages/shell/shell.component').then((m) => m.ShellComponent),
    canActivate: [authGuard],
    children: [
      { path: '', loadComponent: () => import('./pages/home/home.component').then((m) => m.HomeComponent) },
      { path: 'settings', loadComponent: () => import('./pages/settings/settings.component').then((m) => m.SettingsComponent) },
      { path: 'hermes', loadComponent: () => import('./pages/hermes/hermes.component').then((m) => m.HermesComponent) },
      { path: 'mail', loadComponent: () => import('./pages/mail/mail.component').then((m) => m.MailComponent) },
      { path: 'proxy', loadComponent: () => import('./pages/proxy/proxy.component').then((m) => m.ProxyComponent) },
      { path: 'payment', loadComponent: () => import('./pages/payment/payment.component').then((m) => m.PaymentComponent) },
      { path: 'campaigns', loadComponent: () => import('./pages/campaigns/campaigns.component').then((m) => m.CampaignsComponent) },
      { path: 'events', loadComponent: () => import('./pages/events/events.component').then((m) => m.EventsComponent) },
      { path: 'metrics', loadComponent: () => import('./pages/metrics/metrics.component').then((m) => m.MetricsComponent) },
    ],
  },
  { path: '', pathMatch: 'full', redirectTo: 'app' },
];
