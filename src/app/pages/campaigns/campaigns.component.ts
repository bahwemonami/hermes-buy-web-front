import { Component, OnDestroy, OnInit, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient, HttpParams } from '@angular/common/http';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatExpansionModule } from '@angular/material/expansion';
import { MatSelectModule } from '@angular/material/select';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { environment } from '../../../environments/environment';
import { PageHeaderComponent } from '../../components/page-header/page-header.component';
import { ToastService } from '../../core/toast.service';
import {
  ArticleCatalogItem,
  BUILTIN_ARTICLE_CATALOG,
} from '../../data/article-catalog';
import { resolveTargetUrls } from '../../utils/target-urls';
import { I18nService } from '../../core/i18n.service';
import { TranslatePipe } from '../../ui/translate.pipe';

interface DashboardEvent {
  id?: string;
  created_at: string | null;
  level: string;
  type: string;
  message: string;
  payload?: Record<string, unknown> | null;
}

interface WorkerLogInstance {
  instance_id: string;
  path: string;
  exists: boolean;
  tail: string;
  size_bytes: number | null;
}

interface WorkerLogsResponse {
  campaign_id: string;
  instances: WorkerLogInstance[];
  _error?: string;
}

/** Évite d'appeler `/campaigns/{id}/worker-logs` avec un segment invalide (le backend attend un UUID → 422/404 bruyants dans la console). */
const CAMPAIGN_ID_UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function campaignIdLooksValidForApi(id: string | undefined | null): id is string {
  return !!id && CAMPAIGN_ID_UUID.test(String(id).trim());
}

@Component({
  selector: 'app-campaigns',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatSelectModule,
    MatCheckboxModule,
    MatExpansionModule,
    PageHeaderComponent,
    TranslatePipe,
  ],
  template: `
    <div class="page">
      <app-page-header
        [title]="'campaigns.title' | translate"
        [subtitle]="'campaigns.subtitle' | translate"
      />

      <mat-card class="card-elevated" appearance="outlined">
        <mat-card-content>
          <form [formGroup]="f" (ngSubmit)="createDraft()" class="form-section" novalidate>
            <!-- Section 1 : identité + slot -->
            <section class="form-section">
              <h3 class="form-section__title">{{ 'campaigns.new' | translate }}</h3>

              <mat-form-field appearance="outline" subscriptSizing="dynamic">
                <mat-label>{{ 'campaigns.name' | translate }}</mat-label>
                <input matInput formControlName="name" />
              </mat-form-field>

              <div class="form-row">
                <mat-form-field appearance="outline" subscriptSizing="dynamic">
                  <mat-label>{{ 'campaigns.hermesProf' | translate }}</mat-label>
                  <mat-select formControlName="hermes_id">
                    @for (p of hermes; track p.id) {
                      <mat-option [value]="p.id">{{ p.label }}</mat-option>
                    }
                  </mat-select>
                </mat-form-field>
                <mat-form-field appearance="outline" subscriptSizing="dynamic">
                  <mat-label>{{ 'campaigns.mailProf' | translate }}</mat-label>
                  <mat-select formControlName="mail_id">
                    <mat-option [value]="''">{{ 'campaigns.none' | translate }}</mat-option>
                    @for (p of mails; track p.id) {
                      <mat-option [value]="p.id">{{ p.label }}</mat-option>
                    }
                  </mat-select>
                </mat-form-field>
              </div>
              @if (!f.value.mail_id) {
                <p class="form-msg form-msg--warn">
                  {{ 'campaigns.warnNoMail' | translate }}
                </p>
              }

              <div class="form-row">
                <mat-form-field appearance="outline" subscriptSizing="dynamic">
                  <mat-label>{{ 'campaigns.proxyOpt' | translate }}</mat-label>
                  <mat-select formControlName="proxy_id">
                    <mat-option [value]="''">{{ 'campaigns.none' | translate }}</mat-option>
                    @for (p of proxies; track p.id) {
                      <mat-option [value]="p.id">{{ p.label }}</mat-option>
                    }
                  </mat-select>
                </mat-form-field>
                <mat-form-field appearance="outline" subscriptSizing="dynamic">
                  <mat-label>{{ 'campaigns.payOpt' | translate }}</mat-label>
                  <mat-select formControlName="fb_id">
                    <mat-option [value]="''">{{ 'campaigns.none' | translate }}</mat-option>
                    @for (p of payments; track p.id) {
                      <mat-option [value]="p.id">{{ p.label }}</mat-option>
                    }
                  </mat-select>
                </mat-form-field>
              </div>
              @if (!f.value.proxy_id) {
                <p class="form-msg form-msg--warn">
                  {{ 'campaigns.warnNoProxy' | translate }}
                </p>
              }
            </section>

            <!-- Section 2 : fenêtre temporelle -->
            <section class="form-section">
              <h3 class="form-section__title">{{ 'campaigns.window' | translate }}</h3>
              <p class="form-section__hint">
                {{ 'campaigns.windowHint' | translate }}
              </p>

              <mat-form-field appearance="outline" subscriptSizing="dynamic">
                <mat-label>{{ 'campaigns.tz' | translate }}</mat-label>
                <mat-select formControlName="tz">
                  @for (z of tzEurope(); track z.v) {
                    <mat-option [value]="z.v">{{ z.l }}</mat-option>
                  }
                </mat-select>
              </mat-form-field>

              <div class="form-row">
                <mat-form-field appearance="outline" subscriptSizing="dynamic">
                  <mat-label>{{ 'campaigns.startLocal' | translate }}</mat-label>
                  <input matInput type="datetime-local" formControlName="startLocal" />
                </mat-form-field>
                <mat-form-field appearance="outline" subscriptSizing="dynamic">
                  <mat-label>{{ 'campaigns.endLocal' | translate }}</mat-label>
                  <input matInput type="datetime-local" formControlName="endLocal" />
                </mat-form-field>
              </div>
            </section>

            <!-- Section 3 : catalogue articles -->
            <section class="form-section">
              <h3 class="form-section__title">{{ 'campaigns.articles' | translate }}</h3>
              <p class="form-section__hint">
                {{ 'campaigns.articlesHint' | translate }}
              </p>

              <div class="form-actions" style="margin-top:0">
                <label class="file-button">
                  <input type="file" accept=".csv,.txt,text/csv" (change)="onCsv($event)" />
                  {{ 'campaigns.importCsv' | translate }}
                </label>
                <span class="form-section__hint" style="margin:0">
                  {{ 'campaigns.selectedCount' | translate: { n: selectedIds.size, total: articles.length } }}
                </span>
              </div>

              <div class="catalog-list">
                @for (a of articles; track a.id) {
                  <label class="catalog-item">
                    <mat-checkbox
                      [checked]="selectedIds.has(a.id)"
                      (change)="toggleArticle(a.id, $event.checked)"
                    />
                    <span class="catalog-item__body">
                      <span class="catalog-item__name">{{ a.name }}</span>
                      <span class="catalog-item__meta">
                        <span class="catalog-item__sku">{{ a.sku }}</span>
                        @if (a.paramsLine) {
                          <span class="catalog-item__params">{{ a.paramsLine }}</span>
                        }
                      </span>
                    </span>
                  </label>
                }
              </div>
              @if (!selectedIds.size) {
                <p class="form-msg form-msg--warn">{{ 'campaigns.pickOne' | translate }}</p>
              }
            </section>

            <!-- Actions form -->
            <div class="form-actions">
              <button
                mat-flat-button
                color="primary"
                [disabled]="f.invalid || selectedIds.size === 0"
                type="submit"
              >
                {{ 'campaigns.createDraft' | translate }}
              </button>
              <button
                mat-stroked-button
                color="primary"
                [disabled]="f.invalid || selectedIds.size === 0"
                type="button"
                (click)="createDraft(true)"
              >
                {{ 'campaigns.createLaunch' | translate }}
              </button>
            </div>
            @if (msg) {
              <p class="form-msg form-msg--ok" role="status">{{ msg }}</p>
            }
          </form>

          <!-- Liste des campagnes -->
          <div class="table-block">
            <h3 class="form-section__title" style="margin-bottom:0.75rem">{{ 'campaigns.listTitle' | translate }}</h3>
            @if (tableMsg) {
              <p class="form-msg form-msg--ok" role="status" style="margin-bottom:0.75rem">
                {{ tableMsg }}
              </p>
            }
            <p class="form-section__hint" style="margin:0 0 0.75rem">
              {{ 'campaigns.listHint' | translate }}
            </p>

            <mat-accordion class="campaigns-accordion" displayMode="flat">
              @for (r of rows; track r.id) {
                <mat-expansion-panel
                  (opened)="onCampaignPanelOpened(r.id)"
                  (closed)="onCampaignPanelClosed(r.id)"
                >
                  <mat-expansion-panel-header>
                    <mat-panel-title>{{ r.name }}</mat-panel-title>
                    <mat-panel-description>
                      <span class="status-pill" [attr.data-status]="r.status">{{ statusLabel(r.status) }}</span>
                    </mat-panel-description>
                  </mat-expansion-panel-header>

                  <div class="panel-inner">
                    <div class="form-actions" style="margin-top:0">
                      @if (r.status === 'running') {
                        <button mat-flat-button color="warn" type="button" (click)="stop(r.id)">
                          {{ 'campaigns.stop' | translate }}
                        </button>
                      } @else {
                        <button mat-stroked-button color="primary" type="button" (click)="start(r.id)">
                          {{ 'campaigns.start' | translate }}
                        </button>
                        <button mat-flat-button color="primary" type="button" (click)="launchNowCampaign(r.id)">
                          {{ 'campaigns.launchNow' | translate }}
                        </button>
                        <button mat-stroked-button color="warn" type="button" (click)="deleteCampaign(r)">
                          {{ 'campaigns.delete' | translate }}
                        </button>
                      }
                    </div>

                    @if (r.status === 'running') {
                      <p class="form-msg form-msg--ok">
                        <strong>{{ 'campaigns.runningBold' | translate }}</strong>
                        {{ 'campaigns.runningRest' | translate }}
                      </p>
                    }

                    <div class="live-logs">
                      <div class="live-logs__header">
                        <span class="live-badge" [class.live-badge--on]="expandedCampaignId === r.id">
                          <span class="live-badge__dot"></span>
                          {{ 'campaigns.live' | translate }}
                        </span>
                        <span class="form-section__hint" style="margin:0">
                          {{ 'campaigns.liveHint' | translate }}
                        </span>
                      </div>
                      <pre class="mini-shell">{{ campaignLogText[r.id] || ('campaigns.logConnect' | translate) }}</pre>
                    </div>
                  </div>
                </mat-expansion-panel>
              }
            </mat-accordion>

            @if (!rows.length) {
              <p class="table-empty" style="border:1px solid rgb(var(--color-border));border-radius:1rem">
                {{ 'campaigns.emptyList' | translate }}
              </p>
            }
          </div>
        </mat-card-content>
      </mat-card>
    </div>
  `,
  styles: [
    `
      /* Catalogue articles */
      .catalog-list {
        display: flex;
        flex-direction: column;
        gap: 0.25rem;
        max-height: min(60vh, 32rem);
        overflow-y: auto;
        overscroll-behavior: auto;
        border: 1px solid rgb(var(--color-border));
        border-radius: 1rem;
        padding: 0.5rem;
        background: rgb(var(--color-canvas) / 0.4);
      }
      .catalog-item {
        display: flex;
        gap: 0.5rem;
        align-items: flex-start;
        padding: 0.5rem 0.625rem;
        border-radius: 0.625rem;
        cursor: pointer;
        transition: background 0.12s ease;
      }
      .catalog-item:hover {
        background: rgb(var(--color-muted) / 0.4);
      }
      .catalog-item__body {
        display: flex;
        flex-direction: column;
        gap: 0.125rem;
        font-size: 0.875rem;
        line-height: 1.4;
        min-width: 0;
      }
      .catalog-item__name {
        font-weight: 600;
        color: rgb(var(--color-fg));
      }
      .catalog-item__meta {
        display: flex;
        flex-wrap: wrap;
        gap: 0.5rem;
        color: rgb(var(--color-fg-muted));
        font-size: 0.8125rem;
      }
      .catalog-item__sku {
        font-family: 'JetBrains Mono', ui-monospace, monospace;
      }
      .catalog-item__params {
        opacity: 0.85;
      }

      /* Pills statut */
      .status-pill {
        display: inline-flex;
        align-items: center;
        font-size: 0.7rem;
        font-weight: 700;
        text-transform: uppercase;
        letter-spacing: 0.06em;
        padding: 0.2rem 0.625rem;
        border-radius: 999px;
        border: 1px solid rgb(var(--color-border));
        color: rgb(var(--color-fg-muted));
        background: rgb(var(--color-muted) / 0.25);
      }
      .status-pill[data-status='running'] {
        color: rgb(5 150 105);
        border-color: rgb(16 185 129 / 0.5);
        background: rgb(16 185 129 / 0.12);
      }
      .status-pill[data-status='draft'] {
        color: rgb(99 102 241);
        border-color: rgb(99 102 241 / 0.45);
        background: rgb(99 102 241 / 0.1);
      }
      .status-pill[data-status='completed'] {
        color: rgb(8 145 178);
        border-color: rgb(34 211 238 / 0.45);
        background: rgb(34 211 238 / 0.1);
      }
      .status-pill[data-status='failed'],
      .status-pill[data-status='stopped'] {
        color: rgb(190 18 60);
        border-color: rgb(244 63 94 / 0.45);
        background: rgb(244 63 94 / 0.1);
      }

      /* Accordion */
      .campaigns-accordion {
        display: flex;
        flex-direction: column;
        gap: 0.5rem;
      }
      .panel-inner {
        display: flex;
        flex-direction: column;
        gap: 0.875rem;
        padding: 0.5rem 0;
      }

      /* Logs live */
      .live-logs {
        display: flex;
        flex-direction: column;
        gap: 0.5rem;
      }
      .live-logs__header {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 0.75rem;
      }
      .live-badge {
        display: inline-flex;
        align-items: center;
        gap: 0.4rem;
        font-size: 0.7rem;
        text-transform: uppercase;
        letter-spacing: 0.06em;
        font-weight: 600;
        color: rgb(var(--color-fg-muted));
      }
      .live-badge__dot {
        width: 0.5rem;
        height: 0.5rem;
        border-radius: 999px;
        background: rgb(var(--color-fg-muted) / 0.5);
      }
      .live-badge--on {
        color: rgb(5 150 105);
      }
      .live-badge--on .live-badge__dot {
        background: rgb(16 185 129);
        box-shadow: 0 0 0 4px rgb(16 185 129 / 0.2);
        animation: pulse-dot 1.4s ease-in-out infinite;
      }
      @keyframes pulse-dot {
        0%, 100% { opacity: 1; }
        50% { opacity: 0.5; }
      }

      .mini-shell {
        margin: 0;
        font-family: 'JetBrains Mono', ui-monospace, Cascadia Mono, Consolas, monospace;
        font-size: 0.75rem;
        line-height: 1.5;
        padding: 0.875rem 1rem;
        max-height: min(50vh, 32rem);
        overflow: auto;
        overscroll-behavior: auto;
        white-space: pre-wrap;
        word-break: break-word;
        background: #0b0f17;
        color: #e2e8f0;
        border: 1px solid rgb(var(--color-border));
        border-radius: 0.875rem;
      }
      [data-theme='dark'] .mini-shell {
        background: #06090f;
      }

      code {
        font-family: 'JetBrains Mono', ui-monospace, monospace;
        font-size: 0.8125rem;
        padding: 0.05em 0.35em;
        border-radius: 0.375rem;
        background: rgb(var(--color-muted) / 0.4);
      }
    `,
  ],
})
export class CampaignsComponent implements OnInit, OnDestroy {
  msg = '';
  tableMsg = '';
  rows: any[] = [];
  campaignLogText: Record<string, string> = {};
  uiTrace: Record<string, string> = {};
  expandedCampaignId: string | null = null;
  private logPollTimer: ReturnType<typeof setInterval> | null = null;
  hermes: any[] = [];
  mails: any[] = [];
  proxies: any[] = [];
  payments: any[] = [];
  articles: ArticleCatalogItem[] = [...BUILTIN_ARTICLE_CATALOG];
  selectedIds = new Set<string>();
  readonly tzEurope = computed(() => {
    void this.i18n.locale();
    return [
      { v: 'Europe/Paris', l: this.i18n.t('tz.parisShort') },
      { v: 'Europe/Brussels', l: this.i18n.t('tz.brusselsShort') },
      { v: 'Europe/Zurich', l: this.i18n.t('tz.zurichShort') },
      { v: 'Europe/Berlin', l: this.i18n.t('tz.berlinShort') },
      { v: 'Europe/Madrid', l: this.i18n.t('tz.madridShort') },
      { v: 'Europe/Rome', l: this.i18n.t('tz.romeShort') },
      { v: 'Europe/London', l: this.i18n.t('tz.londonShort') },
    ];
  });

  private readonly http = inject(HttpClient);
  private readonly fb = inject(FormBuilder);
  private readonly toast = inject(ToastService);
  private readonly i18n = inject(I18nService);
  f = this.fb.group({
    name: ['Campaign', Validators.required],
    hermes_id: ['', Validators.required],
    mail_id: [''],
    proxy_id: [''],
    fb_id: [''],
    tz: ['Europe/Paris', Validators.required],
    startLocal: [''],
    endLocal: [''],
  });

  ngOnInit() {
    this.load();
    this.http.get<any[]>(`${environment.apiBase}/profiles/hermes`).subscribe((d) => (this.hermes = d));
    this.http.get<any[]>(`${environment.apiBase}/profiles/mail`).subscribe((d) => (this.mails = d));
    this.http.get<any[]>(`${environment.apiBase}/profiles/proxy`).subscribe((d) => (this.proxies = d));
    this.http.get<any[]>(`${environment.apiBase}/profiles/payment-fallback`).subscribe((d) => (this.payments = d));
  }

  statusLabel(status: string): string {
    const k = `campaign.status.${status}`;
    const tr = this.i18n.t(k);
    return tr === k ? status : tr;
  }

  load() {
    this.http.get<any[]>(`${environment.apiBase}/campaigns`).subscribe((d) => {
      this.rows = d;
      if (this.expandedCampaignId) {
        this.refreshCampaignLogs(this.expandedCampaignId);
      }
    });
  }

  onCampaignPanelOpened(campaignId: string) {
    this.stopCampaignLogPoll();
    this.expandedCampaignId = campaignId;
    this.refreshCampaignLogs(campaignId);
    this.logPollTimer = setInterval(() => this.refreshCampaignLogs(campaignId), 1800);
  }

  onCampaignPanelClosed(campaignId: string) {
    if (this.expandedCampaignId !== campaignId) {
      return;
    }
    this.stopCampaignLogPoll();
    this.expandedCampaignId = null;
  }

  ngOnDestroy() {
    this.stopCampaignLogPoll();
  }

  private stopCampaignLogPoll() {
    if (this.logPollTimer !== null) {
      clearInterval(this.logPollTimer);
      this.logPollTimer = null;
    }
  }

  private uiLog(campaignId: string, message: string) {
    const line = `${new Date().toISOString()} [UI] ${message}`;
    const prev = this.uiTrace[campaignId] ?? '';
    const next = prev ? `${prev}\n${line}` : line;
    this.uiTrace[campaignId] = next.length > 16000 ? next.slice(-16000) : next;
  }

  private refreshCampaignLogs(campaignId: string) {
    const params = new HttpParams().set('campaign_id', campaignId).set('limit', '400');

    const workerReq$ =
      campaignIdLooksValidForApi(campaignId) && !/[/%?#]/.test(campaignId)
        ? this.http
            .get<WorkerLogsResponse>(
              `${environment.apiBase}/campaigns/${encodeURIComponent(campaignId)}/worker-logs`
            )
            .pipe(
              catchError((err: unknown) => {
                const he = err as { status?: number; error?: { detail?: unknown } };
                const code = typeof he.status === 'number' ? `${he.status} ` : '';
                const detail =
                  he.error?.detail ?? (err instanceof Error ? err.message : JSON.stringify(he));
                return of({
                  campaign_id: campaignId,
                  instances: [] as WorkerLogInstance[],
                  _error:
                    code +
                    String(detail) +
                    (he.status === 404 ? this.i18n.t('campaigns.log.api404Hint') : ''),
                });
              })
            )
        : of({
            campaign_id: campaignId,
            instances: [] as WorkerLogInstance[],
            _error:
              !campaignIdLooksValidForApi(campaignId) && campaignId
                ? this.i18n.t('campaigns.log.idInvalid', {
                    snippet: String(campaignId).slice(0, 64),
                  })
                : this.i18n.t('campaigns.log.idMissing'),
          });

    forkJoin({
      events: this.http.get<DashboardEvent[]>(`${environment.apiBase}/events`, { params }),
      worker: workerReq$,
    }).subscribe({
      next: ({ events, worker }) => {
        const chron = [...events].reverse();
        const apiBlock = chron
          .map((e) => {
            const extra =
              e.payload && Object.keys(e.payload).length
                ? `\n  payload: ${JSON.stringify(e.payload, null, 2)}`
                : '';
            return `${e.created_at ?? '?'} [${e.level}] ${e.type}\n  ${e.message}${extra}`;
          })
          .join('\n\n');
        let workerBlock = '';
        if (worker._error) {
          workerBlock = this.i18n.t('campaigns.log.workerErr', { detail: worker._error });
        } else if (!worker.instances?.length) {
          workerBlock = this.i18n.t('campaigns.log.noInstances');
        } else {
          workerBlock = worker.instances
            .map((w) => {
              const meta = w.exists
                ? this.i18n.t('campaigns.log.bytesMeta', { n: w.size_bytes ?? '?', path: w.path })
                : this.i18n.t('campaigns.log.missingFile', { path: w.path });
              const body = w.exists && w.tail ? w.tail : this.i18n.t('campaigns.log.emptyTail');
              return `${this.i18n.t('campaigns.log.instance', { id: w.instance_id })}\n${meta}\n\n${body}`;
            })
            .join('\n\n');
        }
        const uiBlock = this.uiTrace[campaignId]
          ? `${this.i18n.t('campaigns.log.ui')}\n${this.uiTrace[campaignId]}\n\n`
          : '';
        this.campaignLogText = {
          ...this.campaignLogText,
          [campaignId]: `${uiBlock}${this.i18n.t('campaigns.log.server')}\n\n${apiBlock || this.i18n.t('campaigns.log.noEvents')}\n\n${this.i18n.t('campaigns.log.worker')}\n\n${workerBlock}`,
        };
      },
      error: () => {
        this.campaignLogText = {
          ...this.campaignLogText,
          [campaignId]:
            (this.uiTrace[campaignId] ? `${this.uiTrace[campaignId]}\n\n` : '') +
            this.i18n.t('campaigns.log.loadFail'),
        };
      },
    });
  }

  toggleArticle(id: string, checked: boolean) {
    if (checked) this.selectedIds.add(id);
    else this.selectedIds.delete(id);
  }

  onCsv(ev: Event) {
    const f = (ev.target as HTMLInputElement).files?.[0];
    if (!f) return;
    const reader = new FileReader();
    reader.onload = () => this.mergeCsv(String(reader.result ?? ''));
    reader.readAsText(f);
    (ev.target as HTMLInputElement).value = '';
  }

  mergeCsv(text: string) {
    const lines = text.split(/\r?\n/).filter((l) => l.trim());
    if (!lines.length) return;
    const split = (row: string) => row.split(/[,;\t]/).map((s) => s.trim().replace(/^"|"$/g, ''));
    const headCells = split(lines[0]).map((c) => c.toLowerCase());
    const hasHeader =
      headCells.some((c) => c === 'sku' || c.includes('sku')) &&
      (headCells.some((c) => c === 'name' || c.includes('nom')) ||
        headCells.some((c) => c.includes('name')));
    const col: Record<string, number> = {};
    if (hasHeader) {
      headCells.forEach((name, i) => {
        col[name] = i;
      });
    }
    const idx = (keys: string[], fallback: number) => {
      for (const k of keys) {
        const j = col[k.toLowerCase()];
        if (j !== undefined) return j;
      }
      return fallback;
    };
    const start = hasHeader ? 1 : 0;
    const extra: ArticleCatalogItem[] = [];
    for (let i = start; i < lines.length; i++) {
      const parts = split(lines[i]);
      if (parts.length < 2) continue;
      if (hasHeader) {
        const ni = idx(['name', 'nom', 'title', 'libellé', 'libelle'], -1);
        const si = idx(['sku', 'reference', 'référence', 'ref'], -1);
        if (si < 0 || si >= parts.length) continue;
        const name = (ni >= 0 ? parts[ni] : '') || this.i18n.t('common.article');
        const sku = parts[si] || '';
        if (!sku.trim()) continue;
        const pUrl = idx(['product_url', 'producturl', 'pdp', 'url'], -1);
        const pPath = idx(['product_path', 'productpath', 'path'], -1);
        const sUrl = idx(['search_url', 'searchurl', 'plp'], -1);
        const sPath = idx(['search_path'], -1);
        const metaParts = parts.filter((_, j) => j !== ni && j !== si && j !== pUrl && j !== pPath && j !== sUrl && j !== sPath);
        extra.push({
          id: `import-${Date.now()}-${i}`,
          name,
          sku,
          paramsLine: metaParts.join(' — ') || '',
          product_url: pUrl >= 0 && parts[pUrl] ? parts[pUrl] : undefined,
          product_path: pPath >= 0 && parts[pPath] ? parts[pPath] : undefined,
          search_url: sUrl >= 0 && parts[sUrl] ? parts[sUrl] : undefined,
          search_path: sPath >= 0 && parts[sPath] ? parts[sPath] : undefined,
        });
      } else {
        extra.push({
          id: `import-${Date.now()}-${i}`,
          name: parts[0] || this.i18n.t('common.article'),
          sku: parts[1],
          paramsLine: parts.slice(2).join(' — ') || '',
        });
      }
    }
    this.articles = [...this.articles, ...extra];
  }

  private defaultTimeWindow(): { start: Date; end: Date } {
    const start = new Date();
    const end = new Date(start.getTime() + 24 * 60 * 60 * 1000);
    return { start, end };
  }

  private resolveTimeWindow(v: Record<string, unknown>): { start: Date; end: Date } | null {
    const sl = String(v['startLocal'] ?? '').trim();
    const el = String(v['endLocal'] ?? '').trim();
    if (!sl && !el) return this.defaultTimeWindow();
    if (sl && el) {
      const start = new Date(sl);
      const end = new Date(el);
      if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || start >= end) return null;
      return { start, end };
    }
    return null;
  }

  createDraft(andLaunch = false) {
    this.msg = '';
    this.tableMsg = '';
    const v = this.f.getRawValue();
    const range = this.resolveTimeWindow(v as Record<string, unknown>);
    if (!range) {
      this.msg = this.i18n.t('campaigns.dateErr');
      return;
    }
    const hermesProf = this.hermes.find((p) => String(p.id) === String(v.hermes_id));
    const profileBase = hermesProf?.base_url as string | undefined;
    const targets = this.articles
      .filter((a) => this.selectedIds.has(a.id))
      .map((a, i) => {
        const urls = resolveTargetUrls(profileBase, a);
        return {
          label: a.name,
          sku_codes: [a.sku],
          quantity: 1,
          priority: i,
          ...urls,
        };
      });
    const body: Record<string, unknown> = {
      name: v.name,
      start_at: range.start.toISOString(),
      end_at: range.end.toISOString(),
      timezone: v.tz,
      parallel_instances: 1,
      first_wins_locked: true,
      allow_3ds_timeout_override: true,
      poll_interval_min_seconds: 8,
      poll_interval_max_seconds: 20,
      poll_jitter_percent: 20,
      max_requests_per_minute: 30,
      human: {},
      network_max_retries: 3,
      network_retry_backoff_ms: 2000,
      targets,
      slots: [
        {
          slot_index: 0,
          hermes_profile_id: v.hermes_id,
          mail_profile_id: v.mail_id ? v.mail_id : null,
          proxy_profile_id: v.proxy_id ? v.proxy_id : null,
          fallback_payment_profile_id: v.fb_id ? v.fb_id : null,
        },
      ],
    };
    this.http.post<{ id: string }>(`${environment.apiBase}/campaigns`, body).subscribe({
      next: (camp) => {
        const cid = camp?.id;
        if (cid) this.uiLog(cid, 'POST /campaigns → brouillon créé.');
        if (andLaunch && cid) {
          this.uiLog(cid, 'Envoi POST /campaigns/{id}/start…');
          this.http.post(`${environment.apiBase}/campaigns/${cid}/start`, {}).subscribe({
            next: () => {
              this.msg = this.i18n.t('campaigns.createdStarted');
              this.uiLog(cid, '/start → OK.');
              this.load();
            },
            error: (e) => {
              this.msg =
                (e.error?.detail as string) || this.i18n.t('campaigns.startErrFallback');
              this.uiLog(
                cid,
                '/start → erreur : ' + ((e.error?.detail as string) || JSON.stringify(e.error)),
              );
            },
          });
          return;
        }
        this.msg = this.i18n.t('campaigns.createdDraft');
        this.load();
      },
      error: (e) => (this.msg = (e.error?.detail as string) || JSON.stringify(e.error)),
    });
  }

  start(id: string) {
    this.tableMsg = '';
    this.uiLog(id, 'POST /campaigns/' + id + '/start…');
    this.http.post(`${environment.apiBase}/campaigns/${id}/start`, {}).subscribe({
      next: () => {
        this.tableMsg = this.i18n.t('campaigns.started');
        this.uiLog(id, '/start → OK.');
        this.load();
      },
      error: (e) => {
        this.uiLog(id, '/start → erreur : ' + ((e.error?.detail as string) || 'inconnue'));
        this.tableMsg = (e.error?.detail as string) || this.i18n.t('campaigns.startErr');
      },
    });
  }

  launchNowCampaign(id: string) {
    this.tableMsg = '';
    this.uiLog(id, 'POST /campaigns/' + id + '/launch-now…');
    this.http.post(`${environment.apiBase}/campaigns/${id}/launch-now`, {}).subscribe({
      next: () => {
        this.tableMsg = this.i18n.t('campaigns.launched');
        this.uiLog(id, '/launch-now → OK.');
        this.load();
      },
      error: (e) => {
        this.uiLog(id, '/launch-now → erreur : ' + ((e.error?.detail as string) || 'inconnue'));
        this.tableMsg = (e.error?.detail as string) || this.i18n.t('campaigns.launchErr');
      },
    });
  }

  stop(id: string) {
    this.tableMsg = '';
    this.uiLog(id, 'POST /campaigns/' + id + '/stop…');
    this.http.post<{ status: string }>(`${environment.apiBase}/campaigns/${id}/stop`, {}).subscribe({
      next: () => {
        this.tableMsg = this.i18n.t('campaigns.stopped');
        this.uiLog(id, '/stop → OK.');
        this.load();
      },
      error: (e) => {
        this.uiLog(id, '/stop → erreur : ' + ((e.error?.detail as string) || 'inconnue'));
        this.tableMsg = (e.error?.detail as string) || this.i18n.t('campaigns.stopErr');
      },
    });
  }

  deleteCampaign(r: { id: string; name: string; status: string }) {
    if (r.status === 'running') {
      this.toast.error(this.i18n.t('campaigns.stopBeforeDelete'));
      return;
    }
    const ok = window.confirm(
      this.i18n.t('campaigns.confirmDelete', { name: r.name }),
    );
    if (!ok) return;
    this.tableMsg = '';
    this.uiLog(r.id, 'DELETE /campaigns/' + r.id + '…');
    this.http.delete(`${environment.apiBase}/campaigns/${r.id}`).subscribe({
      next: () => {
        this.uiLog(r.id, '/delete → OK.');
        this.toast.success(this.i18n.t('campaigns.deleted', { name: r.name }));
        if (this.expandedCampaignId === r.id) {
          this.expandedCampaignId = null;
        }
        delete this.campaignLogText[r.id];
        delete this.uiTrace[r.id];
        this.load();
      },
      error: (e) => {
        const detail = (e?.error?.detail as string) || this.i18n.t('campaigns.deleteErr');
        this.uiLog(r.id, '/delete → erreur : ' + detail);
        this.tableMsg = detail;
        this.toast.error(detail);
      },
    });
  }
}
