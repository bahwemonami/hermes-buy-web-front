import { Component, OnDestroy, computed, effect, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  NavigationEnd,
  Router,
  RouterModule,
  RouterOutlet,
} from '@angular/router';
import { BreakpointObserver, Breakpoints } from '@angular/cdk/layout';
import {
  LayoutDashboard,
  Settings,
  User,
  Mail,
  Cloud,
  CreditCard,
  Megaphone,
  History,
  BarChart3,
  ChevronLeft,
  ChevronRight,
  Menu,
  LogOut,
  X,
} from 'lucide-angular';
import { filter, Subscription } from 'rxjs';
import { map } from 'rxjs/operators';
import { toSignal } from '@angular/core/rxjs-interop';
import { AuthService } from '../../core/auth.service';
import { I18nService } from '../../core/i18n.service';
import { ThemeToggleComponent } from '../../ui/theme-toggle/theme-toggle.component';
import { LanguageSelectComponent } from '../../ui/language-select/language-select.component';
import { AppLucideIconsModule } from '../../ui/icons/app-lucide-icons.module';
import { TranslatePipe } from '../../ui/translate.pipe';
import { environment } from '../../../environments/environment';

const ROUTE_KEYS: Record<string, string> = {
  settings: 'route.settings',
  hermes: 'route.hermes',
  mail: 'route.mail',
  proxy: 'route.proxy',
  payment: 'route.payment',
  campaigns: 'route.campaigns',
  events: 'route.events',
  metrics: 'route.metrics',
};

@Component({
  selector: 'app-shell',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    RouterOutlet,
    AppLucideIconsModule,
    ThemeToggleComponent,
    LanguageSelectComponent,
    TranslatePipe,
  ],
  templateUrl: './shell.component.html',
  styleUrl: './shell.component.scss',
})
export class ShellComponent implements OnDestroy {
  readonly publicDemo = environment.publicDemo;
  readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly breakpoint = inject(BreakpointObserver);
  private readonly sub = new Subscription();
  readonly i18n = inject(I18nService);

  readonly ChevronLeftIcon = ChevronLeft;
  readonly ChevronRightIcon = ChevronRight;
  readonly MenuIcon = Menu;
  readonly LogOutIcon = LogOut;
  readonly XIcon = X;

  readonly isHandset = toSignal(
    this.breakpoint.observe([Breakpoints.Handset, Breakpoints.Small]).pipe(map((r) => r.matches)),
    { initialValue: false },
  );

  readonly collapsed = signal(false);
  readonly mobileOpen = signal(false);

  readonly breadcrumbs = signal<Array<{ label: string; path: string }>>([
    { label: '', path: '/app' },
  ]);

  readonly nav = computed(() => {
    void this.i18n.locale();
    const t = (k: string) => this.i18n.t(k);
    return [
      { path: '/app', label: t('shell.nav.home'), icon: LayoutDashboard, exact: true },
      { path: '/app/settings', label: t('shell.nav.settings'), icon: Settings },
      { path: '/app/hermes', label: t('shell.nav.hermes'), icon: User },
      { path: '/app/mail', label: t('shell.nav.mail'), icon: Mail },
      { path: '/app/proxy', label: t('shell.nav.proxy'), icon: Cloud },
      { path: '/app/payment', label: t('shell.nav.payment'), icon: CreditCard },
      { path: '/app/campaigns', label: t('shell.nav.campaigns'), icon: Megaphone },
      { path: '/app/events', label: t('shell.nav.events'), icon: History },
      { path: '/app/metrics', label: t('shell.nav.metrics'), icon: BarChart3 },
    ];
  });

  constructor() {
    this.sub.add(
      this.router.events
        .pipe(filter((e): e is NavigationEnd => e instanceof NavigationEnd))
        .subscribe(() => this.updateChrome()),
    );
    effect(() => {
      void this.i18n.locale();
      this.updateChrome();
    });
    this.updateChrome();
  }

  ngOnDestroy(): void {
    this.sub.unsubscribe();
  }

  toggleCollapse(): void {
    this.collapsed.update((c) => !c);
  }

  toggleMobileDrawer(): void {
    this.mobileOpen.update((v) => !v);
  }

  private updateChrome(): void {
    const path = this.router.url.split('?')[0];
    const afterApp = path.replace(/^\/app\/?/, '').replace(/\/$/, '');
    const parts = afterApp ? afterApp.split('/').filter(Boolean) : [];

    if (parts.length === 0) {
      this.breadcrumbs.set([{ label: this.i18n.t('shell.crumb.dashboard'), path: '/app' }]);
      return;
    }

    const crumbs: Array<{ label: string; path: string }> = [
      { label: this.i18n.t('shell.crumb.home'), path: '/app' },
    ];
    let acc = '/app';
    for (const part of parts) {
      acc += '/' + part;
      const key = ROUTE_KEYS[part];
      const label = key ? this.i18n.t(key) : part;
      crumbs.push({ label, path: acc });
    }
    this.breadcrumbs.set(crumbs);
  }
}
