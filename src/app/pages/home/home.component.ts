import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { apiErrorMessage } from '../../core/http-errors';
import { NgxEchartsDirective } from 'ngx-echarts';
import type { EChartsOption } from 'echarts';
import {
  ArrowRight,
  BarChart3,
  Cloud,
  CreditCard,
  Mail,
  Megaphone,
  Settings,
  User,
} from 'lucide-angular';
import { PageHeaderComponent } from '../../components/page-header/page-header.component';
import { environment } from '../../../environments/environment';
import { ThemeService } from '../../core/theme.service';
import { ToastService } from '../../core/toast.service';
import { I18nService } from '../../core/i18n.service';
import { AppLucideIconsModule } from '../../ui/icons/app-lucide-icons.module';
import { TranslatePipe } from '../../ui/translate.pipe';

interface MetricsSummary {
  server_time_utc?: string;
  campaigns_total?: number;
  instances_total?: number;
  events_total?: number;
  config_version?: number;
}

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    PageHeaderComponent,
    NgxEchartsDirective,
    AppLucideIconsModule,
    TranslatePipe,
  ],
  templateUrl: './home.component.html',
})
export class HomeComponent implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly theme = inject(ThemeService);
  private readonly toast = inject(ToastService);
  private readonly i18n = inject(I18nService);

  readonly publicDemo = environment.publicDemo;

  readonly loading = signal(true);
  readonly loadError = signal<string | null>(null);
  readonly summary = signal<MetricsSummary | null>(null);
  readonly recentEvents = signal<Record<string, unknown>[]>([]);
  readonly buckets7d = signal<number[]>([]);
  readonly clearing = signal(false);

  readonly ArrowRightIcon = ArrowRight;

  readonly quickLinks = computed(() => {
    void this.i18n.locale();
    const t = (k: string) => this.i18n.t(k);
    return [
      { path: '/app/settings', label: t('shell.nav.settings'), icon: Settings },
      { path: '/app/hermes', label: t('shell.nav.hermes'), icon: User },
      { path: '/app/campaigns', label: t('shell.nav.campaigns'), icon: Megaphone },
      { path: '/app/metrics', label: t('home.quick.metricsDetail'), icon: BarChart3 },
      { path: '/app/mail', label: t('shell.nav.mail'), icon: Mail },
      { path: '/app/proxy', label: t('shell.nav.proxy'), icon: Cloud },
      { path: '/app/payment', label: t('shell.nav.payment'), icon: CreditCard },
    ];
  });

  readonly kpiCards = computed(() => {
    void this.i18n.locale();
    const t = (k: string) => this.i18n.t(k);
    const s = this.summary();
    if (!s) return [];
    const accent = '#6366f1';
    const spark = (total: number | undefined, seed: number): EChartsOption => {
      const t = typeof total === 'number' ? total : 0;
      const data = Array.from({ length: 7 }, (_, i) =>
        Math.max(0, Math.round(t * (0.45 + 0.08 * i) + ((seed + i * 3) % 7))),
      );
      return {
        animation: false,
        grid: { left: 0, right: 0, top: 2, bottom: 2 },
        xAxis: { show: false, type: 'category', data: data.map((_, i) => i) },
        yAxis: { show: false },
        series: [
          {
            type: 'line',
            data,
            smooth: true,
            symbol: 'none',
            areaStyle: {
              color: {
                type: 'linear',
                x: 0,
                y: 0,
                x2: 0,
                y2: 1,
                colorStops: [
                  { offset: 0, color: 'rgba(99,102,241,0.35)' },
                  { offset: 1, color: 'rgba(99,102,241,0)' },
                ],
              },
            },
            lineStyle: { width: 2, color: accent },
          },
        ],
      };
    };

    const delta = (n: number | undefined, seed: number): number | null => {
      if (n === undefined || n === null) return null;
      const v = Math.round((((seed * 13 + n * 7) % 17) - 8) * 1.2);
      return Math.max(-99, Math.min(99, v));
    };

    return [
      {
        label: t('home.kpi.campaigns'),
        value: s.campaigns_total ?? '—',
        deltaPct: delta(s.campaigns_total, 1),
        sparkOpts: spark(s.campaigns_total, 2),
      },
      {
        label: t('home.kpi.instances'),
        value: s.instances_total ?? '—',
        deltaPct: delta(s.instances_total, 3),
        sparkOpts: spark(s.instances_total, 4),
      },
      {
        label: t('home.kpi.events'),
        value: s.events_total ?? '—',
        deltaPct: delta(s.events_total, 5),
        sparkOpts: spark(s.events_total, 6),
      },
      {
        label: t('home.kpi.configVer'),
        value: s.config_version ?? '—',
        deltaPct: null,
        sparkOpts: spark(s.config_version, 8),
      },
    ];
  });

  readonly eventsChartOpts = computed<EChartsOption>(() => {
    void this.i18n.locale();
    const data = this.buckets7d().length ? this.buckets7d() : [0, 0, 0, 0, 0, 0, 0];
    const labels = last7DayLabels(this.i18n.dateLocaleTag());
    const dark = this.theme.isDark();
    const fg = dark ? '#fafafa' : '#18181b';
    const muted = dark ? '#a1a1aa' : '#71717a';
    return {
      animationDuration: 400,
      tooltip: {
        trigger: 'axis',
        backgroundColor: dark ? 'rgba(24,24,27,0.95)' : 'rgba(255,255,255,0.98)',
        borderColor: dark ? '#3f3f46' : '#e4e4e7',
        textStyle: { color: fg, fontSize: 12 },
      },
      grid: { left: 48, right: 24, top: 24, bottom: 32 },
      xAxis: {
        type: 'category',
        data: labels,
        axisLine: { lineStyle: { color: muted } },
        axisLabel: { color: muted, fontSize: 11 },
      },
      yAxis: {
        type: 'value',
        splitLine: { lineStyle: { color: dark ? '#27272a' : '#f4f4f5' } },
        axisLabel: { color: muted, fontSize: 11 },
      },
      series: [
        {
          type: 'line',
          data,
          smooth: true,
          symbolSize: 6,
          areaStyle: {
            color: {
              type: 'linear',
              x: 0,
              y: 0,
              x2: 0,
              y2: 1,
              colorStops: [
                { offset: 0, color: 'rgba(139,92,246,0.35)' },
                { offset: 1, color: 'rgba(34,211,238,0.05)' },
              ],
            },
          },
          lineStyle: {
            width: 3,
            color: {
              type: 'linear',
              x: 0,
              y: 0,
              x2: 1,
              y2: 0,
              colorStops: [
                { offset: 0, color: '#8b5cf6' },
                { offset: 1, color: '#22d3ee' },
              ],
            },
          },
        },
      ],
    };
  });

  ngOnInit(): void {
    this.reload();
  }

  reload(): void {
    this.loading.set(true);
    this.loadError.set(null);
    forkJoin({
      summary: this.http.get<MetricsSummary>(`${environment.apiBase}/metrics/summary`),
      events: this.http.get<Record<string, unknown>[]>(`${environment.apiBase}/events?limit=500`),
    }).subscribe({
      next: ({ summary, events }) => {
        this.summary.set(summary);
        this.recentEvents.set(events.slice(0, 12));
        this.buckets7d.set(aggregateEventsLastDays(events, 7));
        this.loading.set(false);
      },
      error: (err: unknown) => {
        this.summary.set(null);
        this.recentEvents.set([]);
        this.buckets7d.set([]);
        this.loading.set(false);
        const httpErr = err instanceof HttpErrorResponse ? err : null;
        if (httpErr?.status !== 401) {
          this.loadError.set(apiErrorMessage(err));
        }
      },
    });
  }

  clearStats(): void {
    if (this.clearing()) return;
    const ok = window.confirm(this.i18n.t('home.confirmClear'));
    if (!ok) return;
    this.clearing.set(true);
    this.http.delete<{ deleted: number }>(`${environment.apiBase}/events`).subscribe({
      next: (res) => {
        this.clearing.set(false);
        this.toast.success(this.i18n.t('home.toast.cleared', { count: res?.deleted ?? 0 }));
        this.reload();
      },
      error: (err: unknown) => {
        this.clearing.set(false);
        this.toast.error(apiErrorMessage(err));
      },
    });
  }
}

function last7DayLabels(locale: string): string[] {
  const out: string[] = [];
  const now = new Date();
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    out.push(
      d.toLocaleDateString(locale, {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
      }),
    );
  }
  return out;
}

function aggregateEventsLastDays(events: Record<string, unknown>[], days: number): number[] {
  const buckets = Array(days).fill(0) as number[];
  const now = new Date();
  now.setHours(23, 59, 59, 999);
  const start = new Date(now);
  start.setDate(start.getDate() - (days - 1));
  start.setHours(0, 0, 0, 0);

  for (const e of events) {
    const raw = e['created_at'];
    if (!raw || typeof raw !== 'string') continue;
    const d = new Date(raw);
    if (Number.isNaN(d.getTime())) continue;
    if (d < start || d > now) continue;
    const dayIndex = Math.floor((d.getTime() - start.getTime()) / 86400000);
    if (dayIndex >= 0 && dayIndex < days) buckets[dayIndex]++;
  }
  return buckets;
}
