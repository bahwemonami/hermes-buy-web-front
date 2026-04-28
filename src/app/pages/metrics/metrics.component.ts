import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { apiErrorMessage } from '../../core/http-errors';
import { NgxEchartsDirective } from 'ngx-echarts';
import type { EChartsOption } from 'echarts';
import { PageHeaderComponent } from '../../components/page-header/page-header.component';
import { environment } from '../../../environments/environment';
import { ThemeService } from '../../core/theme.service';
import { ToastService } from '../../core/toast.service';
import { I18nService } from '../../core/i18n.service';
import { TranslatePipe } from '../../ui/translate.pipe';

@Component({
  selector: 'app-metrics',
  standalone: true,
  imports: [CommonModule, RouterLink, PageHeaderComponent, NgxEchartsDirective, TranslatePipe],
  templateUrl: './metrics.component.html',
})
export class MetricsComponent implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly theme = inject(ThemeService);
  private readonly toast = inject(ToastService);
  private readonly i18n = inject(I18nService);

  readonly publicDemo = environment.publicDemo;

  readonly loading = signal(true);
  readonly loadError = signal<string | null>(null);
  readonly summary = signal<Record<string, unknown> | null>(null);
  readonly campaigns = signal<Record<string, unknown>[]>([]);
  readonly buckets7d = signal<number[]>([]);
  readonly rawJson = signal<string>('');
  readonly clearing = signal(false);

  readonly statTiles = computed(() => {
    void this.i18n.locale();
    const t = (k: string) => this.i18n.t(k);
    const s = this.summary();
    if (!s) return [];
    return [
      { label: t('metrics.tile.campaigns'), value: String(s['campaigns_total'] ?? '—') },
      { label: t('metrics.tile.instances'), value: String(s['instances_total'] ?? '—') },
      { label: t('metrics.tile.events'), value: String(s['events_total'] ?? '—') },
      { label: t('metrics.tile.configVer'), value: String(s['config_version'] ?? '—') },
    ];
  });

  readonly lineOpts = computed<EChartsOption>(() => {
    void this.i18n.locale();
    return lineChartTheme(
      this.buckets7d(),
      this.theme.isDark(),
      this.i18n.dateLocaleTag(),
    );
  });

  readonly donutOpts = computed<EChartsOption>(() => {
    void this.i18n.locale();
    const unknown = this.i18n.t('metrics.unknown');
    const empty = this.i18n.t('metrics.noData');
    return donutStatusTheme(
      statusCounts(this.campaigns(), unknown, (s) => this.translateStatus(s)),
      this.theme.isDark(),
      empty,
    );
  });

  readonly barOpts = computed<EChartsOption>(() => {
    void this.i18n.locale();
    const t = (k: string) => this.i18n.t(k);
    return barTotalsTheme(this.summary(), this.theme.isDark(), [
      t('metrics.bar.campaigns'),
      t('metrics.bar.instances'),
      t('metrics.bar.events'),
    ]);
  });

  private translateStatus(status: string): string {
    const key = `campaign.status.${status}`;
    const tr = this.i18n.t(key);
    return tr === key ? status : tr;
  }

  ngOnInit(): void {
    this.reload();
  }

  reload(): void {
    this.loading.set(true);
    this.loadError.set(null);
    forkJoin({
      summary: this.http.get<Record<string, unknown>>(`${environment.apiBase}/metrics/summary`),
      campaigns: this.http.get<Record<string, unknown>[]>(`${environment.apiBase}/campaigns`),
      events: this.http.get<Record<string, unknown>[]>(`${environment.apiBase}/events?limit=800`),
    }).subscribe({
      next: ({ summary, campaigns, events }) => {
        this.summary.set(summary);
        this.campaigns.set(campaigns);
        this.buckets7d.set(aggregateEventsLastDays(events, 7));
        this.rawJson.set(
          JSON.stringify({ summary, campaigns_count: campaigns.length, events_sample: events.length }, null, 2),
        );
        this.loading.set(false);
      },
      error: (err: unknown) => {
        this.summary.set(null);
        this.campaigns.set([]);
        this.buckets7d.set([]);
        this.rawJson.set('');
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

function lineChartTheme(data: number[], dark: boolean, locale: string): EChartsOption {
  const labels = last7DayLabels(locale);
  const muted = dark ? '#a1a1aa' : '#71717a';
  return {
    grid: { left: 44, right: 20, top: 20, bottom: 28 },
    tooltip: { trigger: 'axis' },
    xAxis: {
      type: 'category',
      data: labels,
      axisLabel: { color: muted, fontSize: 10 },
    },
    yAxis: {
      type: 'value',
      splitLine: { lineStyle: { color: dark ? '#27272a' : '#f4f4f5' } },
      axisLabel: { color: muted, fontSize: 10 },
    },
    series: [
      {
        type: 'line',
        data: data.length ? data : [0, 0, 0, 0, 0, 0, 0],
        smooth: true,
        areaStyle: { color: 'rgba(99,102,241,0.12)' },
        lineStyle: { color: '#6366f1', width: 2 },
        itemStyle: { color: '#6366f1' },
      },
    ],
  };
}

function statusCounts(
  rows: Record<string, unknown>[],
  unknownLabel: string,
  mapName: (raw: string) => string,
): { name: string; value: number }[] {
  const m: Record<string, number> = {};
  for (const r of rows) {
    const raw = r['status'];
    const key = raw != null && String(raw) !== '' ? String(raw) : null;
    const label = key ? mapName(key) : unknownLabel;
    m[label] = (m[label] ?? 0) + 1;
  }
  return Object.entries(m).map(([name, value]) => ({ name, value }));
}

function donutTheme(dark: boolean): Partial<EChartsOption> {
  return {
    tooltip: { trigger: 'item' },
    legend: {
      bottom: 0,
      textStyle: { color: dark ? '#e4e4e7' : '#3f3f46', fontSize: 11 },
    },
    textStyle: { color: dark ? '#fafafa' : '#18181b' },
  };
}

function donutStatusTheme(
  seriesData: { name: string; value: number }[],
  dark: boolean,
  emptyLabel: string,
): EChartsOption {
  return {
    ...donutTheme(dark),
    series: [
      {
        type: 'pie',
        radius: ['45%', '72%'],
        avoidLabelOverlap: true,
        itemStyle: {
          borderRadius: 8,
          borderColor: dark ? '#27272a' : '#fff',
          borderWidth: 2,
        },
        label: { color: dark ? '#fafafa' : '#18181b' },
        data: seriesData.length ? seriesData : [{ name: emptyLabel, value: 1 }],
        color: ['#6366f1', '#8b5cf6', '#22d3ee', '#f59e0b', '#10b981', '#f43f5e'],
      },
    ],
  };
}

function barTotalsTheme(
  summary: Record<string, unknown> | null,
  dark: boolean,
  cats: string[],
): EChartsOption {
  const muted = dark ? '#a1a1aa' : '#71717a';
  const vals = [
    Number(summary?.['campaigns_total'] ?? 0),
    Number(summary?.['instances_total'] ?? 0),
    Number(summary?.['events_total'] ?? 0),
  ];
  return {
    grid: { left: 48, right: 24, top: 24, bottom: 40 },
    tooltip: { trigger: 'axis' },
    xAxis: {
      type: 'category',
      data: cats,
      axisLabel: { color: muted },
    },
    yAxis: {
      type: 'value',
      splitLine: { lineStyle: { color: dark ? '#27272a' : '#f4f4f5' } },
      axisLabel: { color: muted },
    },
    series: [
      {
        type: 'bar',
        data: vals,
        barWidth: '42%',
        itemStyle: {
          borderRadius: [10, 10, 0, 0],
          color: {
            type: 'linear',
            x: 0,
            y: 0,
            x2: 0,
            y2: 1,
            colorStops: [
              { offset: 0, color: '#8b5cf6' },
              { offset: 1, color: '#22d3ee' },
            ],
          },
        },
      },
    ],
  };
}
