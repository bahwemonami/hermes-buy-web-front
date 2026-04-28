import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatTableModule } from '@angular/material/table';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatSelectModule } from '@angular/material/select';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { environment } from '../../../environments/environment';
import { PageHeaderComponent } from '../../components/page-header/page-header.component';
import { ToastService } from '../../core/toast.service';
import { I18nService } from '../../core/i18n.service';
import { TranslatePipe } from '../../ui/translate.pipe';

interface ProxyRow {
  id: string;
  label: string;
  enabled: boolean;
  scheme: string | null;
  host: string | null;
  port: number | null;
  has_auth: boolean;
}

interface ProxyEditForm {
  id: string;
  label: string;
  enabled: boolean;
  scheme: string | null;
  host: string | null;
  port: number | null;
  username: string | null;
  bypass_domains: string[];
  connect_timeout_ms: number;
  has_password: boolean;
}

interface ProxyBulkConnectivityRow {
  host: string;
  port: number;
  scheme: string;
  ok: boolean;
  detail?: string | null;
}

interface ProxyBulkOut {
  created: number;
  skipped: number;
  duplicates: number;
  errors?: string[];
  connectivity?: ProxyBulkConnectivityRow[];
}

@Component({
  selector: 'app-proxy',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatTableModule,
    MatSlideToggleModule,
    MatProgressSpinnerModule,
    PageHeaderComponent,
    TranslatePipe,
  ],
  template: `
    <div class="page">
      <app-page-header [title]="'proxy.title' | translate" [subtitle]="'proxy.subtitle' | translate" />

      <mat-card class="card-elevated" appearance="outlined">
        <mat-card-content>
          <!-- Section 1 : import groupé -->
          <section class="form-section">
            <h3 class="form-section__title">{{ 'proxy.bulk' | translate }}</h3>
            <p class="form-section__hint">
              {{ 'proxy.bulkHint' | translate }}
            </p>

            <form [formGroup]="bulkForm" class="form-section">
              <mat-form-field appearance="outline" subscriptSizing="dynamic">
                <mat-label>{{ 'proxy.lines' | translate }}</mat-label>
                <textarea
                  matInput
                  rows="6"
                  formControlName="bulkLines"
                  placeholder="proxy.example.com:1080&#10;user:pass&#64;proxy.example.com:1080"
                ></textarea>
              </mat-form-field>

              <div class="form-row">
                <mat-form-field appearance="outline" subscriptSizing="dynamic">
                  <mat-label>{{ 'proxy.extraUser' | translate }}</mat-label>
                  <input matInput formControlName="extraUser" />
                </mat-form-field>
                <mat-form-field appearance="outline" subscriptSizing="dynamic">
                  <mat-label>{{ 'proxy.extraPass' | translate }}</mat-label>
                  <input matInput type="password" formControlName="extraPass" autocomplete="new-password" />
                </mat-form-field>
              </div>

              <div class="form-actions">
                <label class="file-button" [class.file-button--disabled]="bulkImporting">
                  <input
                    type="file"
                    accept=".txt,.csv,text/plain"
                    [disabled]="bulkImporting"
                    (change)="onBulkFile($event)"
                  />
                  {{ 'proxy.loadFile' | translate }}
                </label>
                <button
                  mat-flat-button
                  color="primary"
                  type="button"
                  [disabled]="bulkImporting"
                  (click)="submitBulk()"
                >
                  @if (bulkImporting) {
                    <mat-spinner diameter="18" class="btn-inline-spinner" />
                  }
                  {{ bulkImporting ? ('proxy.importing' | translate) : ('proxy.importBtn' | translate) }}
                </button>
              </div>

              @if (bulkImporting || bulkStreamLog) {
                <pre class="bulk-stream-log">{{ bulkStreamLog }}</pre>
              }

              @if (bulkMsg) {
                <p
                  class="form-msg"
                  [class.form-msg--ok]="bulkConnFailures.length === 0"
                  [class.form-msg--warn]="bulkConnFailures.length > 0"
                  role="status"
                >
                  {{ bulkMsg }}
                </p>
              }
              @if (bulkConnFailures.length) {
                <ul class="bulk-conn-failures" role="list">
                  @for (f of bulkConnFailures; track f.key) {
                    <li>
                      <code>{{ f.scheme }}://{{ f.host }}:{{ f.port }}</code>
                      @if (f.detail) {
                        <span class="bulk-conn-failures__detail"> — {{ f.detail }}</span>
                      }
                    </li>
                  }
                </ul>
              }
            </form>
          </section>

          <!-- Section 2 : ajout / édition manuel -->
          <section class="form-section">
            <h3 class="form-section__title">
              {{ editingId ? ('proxy.editTitle' | translate) : ('proxy.addTitle' | translate) }}
            </h3>
            @if (editingId && hasPassword) {
              <p class="form-section__hint">
                {{ 'proxy.pwdKeepHint' | translate }}
              </p>
            }

            <form [formGroup]="form" (ngSubmit)="save()" class="form-section">
              <div class="form-row">
                <mat-form-field appearance="outline" subscriptSizing="dynamic">
                  <mat-label>{{ 'proxy.label' | translate }}</mat-label>
                  <input matInput formControlName="label" />
                </mat-form-field>
                <mat-form-field appearance="outline" subscriptSizing="dynamic">
                  <mat-label>{{ 'proxy.scheme' | translate }}</mat-label>
                  <mat-select formControlName="scheme">
                    <mat-option value="socks5">socks5</mat-option>
                    <mat-option value="socks4">socks4</mat-option>
                    <mat-option value="http">http</mat-option>
                    <mat-option value="https">https</mat-option>
                  </mat-select>
                </mat-form-field>
              </div>

              <div class="form-row">
                <mat-form-field appearance="outline" subscriptSizing="dynamic" style="flex:2 1 18rem">
                  <mat-label>{{ 'proxy.host' | translate }}</mat-label>
                  <input matInput formControlName="host" />
                </mat-form-field>
                <mat-form-field appearance="outline" subscriptSizing="dynamic" style="flex:1 1 6rem">
                  <mat-label>{{ 'proxy.port' | translate }}</mat-label>
                  <input matInput type="number" formControlName="port" />
                </mat-form-field>
              </div>

              <div class="form-row">
                <mat-form-field appearance="outline" subscriptSizing="dynamic">
                  <mat-label>{{ 'proxy.username' | translate }}</mat-label>
                  <input matInput formControlName="username" autocomplete="off" />
                </mat-form-field>
                <mat-form-field appearance="outline" subscriptSizing="dynamic">
                  <mat-label>{{ editingId && hasPassword ? ('proxy.passwordKeep' | translate) : ('proxy.password' | translate) }}</mat-label>
                  <input matInput type="password" formControlName="password" autocomplete="new-password" />
                </mat-form-field>
              </div>

              <div class="enabled-toggle">
                <mat-slide-toggle formControlName="enabled">
                  {{ 'proxy.enabled' | translate }}
                </mat-slide-toggle>
              </div>

              <div class="form-actions">
                <button mat-flat-button color="primary" [disabled]="form.invalid" type="submit">
                  {{ editingId ? ('proxy.update' | translate) : ('proxy.create' | translate) }}
                </button>
                @if (editingId) {
                  <button mat-button type="button" (click)="cancelEdit()">{{ 'proxy.cancelEdit' | translate }}</button>
                }
              </div>
            </form>
          </section>

          <!-- Tableau des proxies -->
          <div class="table-block">
            <h3 class="form-section__title" style="margin-bottom:0.75rem">{{ 'proxy.tableTitle' | translate }}</h3>
            <div class="table-in-card">
              <table mat-table [dataSource]="rows">
                <ng-container matColumnDef="label">
                  <th mat-header-cell *matHeaderCellDef>{{ 'proxy.col.label' | translate }}</th>
                  <td mat-cell *matCellDef="let r">{{ r.label }}</td>
                </ng-container>
                <ng-container matColumnDef="act">
                  <th mat-header-cell *matHeaderCellDef>{{ 'proxy.col.status' | translate }}</th>
                  <td mat-cell *matCellDef="let r">
                    <span class="status-pill" [class.status-pill--on]="r.enabled">
                      {{ r.enabled ? ('proxy.active' | translate) : ('proxy.disabled' | translate) }}
                    </span>
                  </td>
                </ng-container>
                <ng-container matColumnDef="ops">
                  <th mat-header-cell *matHeaderCellDef style="text-align:right"></th>
                  <td mat-cell *matCellDef="let r" style="text-align:right">
                    <div class="row-actions">
                      <button mat-stroked-button type="button" (click)="editRow(r)">{{ 'proxy.edit' | translate }}</button>
                      <button mat-stroked-button color="warn" type="button" (click)="deleteRow(r)">
                        {{ 'proxy.delete' | translate }}
                      </button>
                    </div>
                  </td>
                </ng-container>
                <tr mat-header-row *matHeaderRowDef="cols"></tr>
                <tr mat-row *matRowDef="let r; columns: cols"></tr>
              </table>
              @if (!rows.length) {
                <p class="table-empty">{{ 'proxy.empty' | translate }}</p>
              }
            </div>
          </div>
        </mat-card-content>
      </mat-card>
    </div>
  `,
  styles: [
    `
      code {
        font-family: 'JetBrains Mono', ui-monospace, monospace;
        font-size: 0.8125rem;
        padding: 0.05em 0.35em;
        border-radius: 0.375rem;
        background: rgb(var(--color-muted) / 0.4);
      }
      .enabled-toggle {
        padding: 0.25rem 0;
      }
      .status-pill {
        display: inline-flex;
        align-items: center;
        font-size: 0.75rem;
        font-weight: 600;
        padding: 0.2rem 0.625rem;
        border-radius: 999px;
        border: 1px solid rgb(var(--color-border));
        color: rgb(var(--color-fg-muted));
        background: rgb(var(--color-muted) / 0.25);
      }
      .status-pill--on {
        color: rgb(5 150 105);
        border-color: rgb(16 185 129 / 0.45);
        background: rgb(16 185 129 / 0.12);
      }
      .row-actions {
        display: inline-flex;
        gap: 0.5rem;
        flex-wrap: wrap;
        justify-content: flex-end;
      }
      .bulk-conn-failures {
        margin: 0.5rem 0 0;
        padding-left: 1.25rem;
        font-size: 0.8125rem;
        color: rgb(var(--color-fg-muted));
        max-height: 12rem;
        overflow-y: auto;
      }
      .bulk-conn-failures code {
        font-size: 0.75rem;
      }
      .bulk-conn-failures__detail {
        word-break: break-word;
      }
      .btn-inline-spinner {
        display: inline-block;
        margin-right: 0.5rem;
        vertical-align: middle;
      }
      .file-button--disabled {
        pointer-events: none;
        opacity: 0.55;
      }
      .bulk-stream-log {
        margin: 0.75rem 0 0;
        font-family: 'JetBrains Mono', ui-monospace, Cascadia Mono, Consolas, monospace;
        font-size: 0.75rem;
        line-height: 1.5;
        padding: 0.75rem 1rem;
        max-height: min(40vh, 20rem);
        overflow: auto;
        white-space: pre-wrap;
        word-break: break-word;
        background: rgb(var(--color-muted) / 0.35);
        border: 1px solid rgb(var(--color-border));
        border-radius: 0.75rem;
        color: rgb(var(--color-fg));
      }
      [data-theme='dark'] .bulk-stream-log {
        background: rgb(var(--color-muted) / 0.22);
      }
    `,
  ],
})
export class ProxyComponent implements OnInit {
  cols = ['label', 'act', 'ops'];
  rows: ProxyRow[] = [];
  bulkMsg = '';
  bulkConnFailures: { key: string; scheme: string; host: string; port: number; detail?: string | null }[] = [];
  bulkImporting = false;
  bulkStreamLog = '';
  editingId: string | null = null;
  hasPassword = false;
  private readonly http = inject(HttpClient);
  private readonly fb = inject(FormBuilder);
  private readonly toast = inject(ToastService);
  private readonly i18n = inject(I18nService);

  bulkForm = this.fb.group({
    bulkLines: [''],
    extraUser: [''],
    extraPass: [''],
  });

  form = this.fb.group({
    label: ['', Validators.required],
    enabled: [false],
    scheme: ['socks5'],
    host: [''],
    port: [1080],
    username: [''],
    password: [''],
  });

  ngOnInit() {
    this.load();
  }

  load() {
    this.http.get<ProxyRow[]>(`${environment.apiBase}/profiles/proxy`).subscribe((d) => (this.rows = d));
  }

  onBulkFile(ev: Event) {
    const f = (ev.target as HTMLInputElement).files?.[0];
    if (!f) return;
    const r = new FileReader();
    r.onload = () => this.bulkForm.patchValue({ bulkLines: String(r.result ?? '') });
    r.readAsText(f);
    (ev.target as HTMLInputElement).value = '';
  }

  submitBulk() {
    void this.runBulkImportStream();
  }

  private async runBulkImportStream() {
    this.bulkMsg = '';
    this.bulkConnFailures = [];
    this.bulkStreamLog = '';
    const v = this.bulkForm.getRawValue();
    const lines = (v.bulkLines ?? '')
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (!lines.length) {
      this.bulkMsg = this.i18n.t('proxy.noLines');
      return;
    }

    this.bulkImporting = true;
    this.bulkForm.disable();
    this.appendBulkLog(this.i18n.t('proxy.stream.sendLines'));

    if (environment.publicDemo) {
      window.setTimeout(() => {
        this.appendBulkLog(
          this.i18n.t('proxy.stream.prepare', { pending: lines.length, skipped: 0, dup: 0 }),
        );
        this.appendBulkLog('[démo] Import simulé — aucune requête vers un serveur.');
        this.bulkMsg = '';
        this.load();
        this.bulkImporting = false;
        this.bulkForm.enable();
      }, 350);
      return;
    }

    const token = localStorage.getItem('hb_token');
    try {
      const res = await fetch(`${environment.apiBase}/profiles/proxy/bulk/stream`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          lines,
          extra_username: v.extraUser?.trim() || null,
          extra_password: v.extraPass || null,
        }),
      });

      if (!res.ok) {
        const t = await res.text();
        let detail = this.i18n.t('proxy.httpErr', { status: res.status });
        try {
          const j = JSON.parse(t) as { detail?: unknown };
          if (j?.detail != null) {
            detail = typeof j.detail === 'string' ? j.detail : JSON.stringify(j.detail);
          }
        } catch {
          if (t) detail = t.slice(0, 500);
        }
        this.bulkMsg = detail;
        return;
      }

      await this.consumeBulkNdjsonStream(res);
    } catch (e) {
      this.bulkMsg = e instanceof Error ? e.message : this.i18n.t('proxy.netErr');
    } finally {
      this.bulkImporting = false;
      this.bulkForm.enable();
    }
  }

  private appendBulkLog(message: string) {
    const ts = new Date().toLocaleTimeString(this.i18n.dateLocaleTag(), {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
    this.bulkStreamLog += `[${ts}] ${message}\n`;
  }

  private async consumeBulkNdjsonStream(res: Response) {
    const reader = res.body?.getReader();
    if (!reader) {
      this.bulkMsg = this.i18n.t('proxy.serverEmpty');
      return;
    }
    const dec = new TextDecoder();
    let buffer = '';
    while (true) {
      const { done, value } = await reader.read();
      buffer += dec.decode(value ?? new Uint8Array(), { stream: !done });
      const segments = buffer.split('\n');
      buffer = segments.pop() ?? '';
      for (let rawLine of segments) {
        rawLine = rawLine.trim();
        if (!rawLine) continue;
        let ev: Record<string, unknown>;
        try {
          ev = JSON.parse(rawLine) as Record<string, unknown>;
        } catch {
          this.appendBulkLog(this.i18n.t('proxy.stream.badJson', { snippet: rawLine.slice(0, 120) }));
          continue;
        }
        const typ = ev['type'];
        if (typ === 'start') {
          const pending = Number(ev['pending'] ?? 0);
          const skipped = Number(ev['skipped'] ?? 0);
          const duplicates = Number(ev['duplicates'] ?? 0);
          this.appendBulkLog(
            this.i18n.t('proxy.stream.prepare', {
              pending,
              skipped,
              dup: duplicates,
            }),
          );
          const parseErrors = ev['parse_errors'];
          if (Array.isArray(parseErrors) && parseErrors.length) {
            const max = 6;
            for (const err of parseErrors.slice(0, max)) {
              this.appendBulkLog(this.i18n.t('proxy.stream.parseErr', { err: String(err) }));
            }
            if (parseErrors.length > max) {
              this.appendBulkLog(this.i18n.t('proxy.stream.parseMore', { n: parseErrors.length - max }));
            }
          }
        } else if (typ === 'check') {
          const ok = ev['ok'] === true;
          const host = String(ev['host'] ?? '');
          const port = ev['port'];
          const scheme = String(ev['scheme'] ?? '');
          const detail = ev['detail'] != null ? String(ev['detail']) : '';
          this.appendBulkLog(
            ok
              ? this.i18n.t('proxy.stream.lineOk', { scheme, host, port: String(port) })
              : this.i18n.t('proxy.stream.lineFail', {
                  scheme,
                  host,
                  port: String(port),
                  detail: detail ? ` — ${detail}` : '',
                }),
          );
        } else if (typ === 'done') {
          const summary = ev['summary'] as ProxyBulkOut | undefined;
          if (summary) {
            this.finalizeBulkFromSummary(summary);
          }
          this.appendBulkLog(this.i18n.t('proxy.stream.finished'));
        }
      }
      if (done) break;
    }
  }

  private finalizeBulkFromSummary(o: ProxyBulkOut) {
    const conn = o.connectivity ?? [];
    const bad = conn.filter((c) => !c.ok);
    const good = conn.filter((c) => c.ok).length;
    let msg = this.i18n.t('proxy.bulk.summary', {
      created: o.created,
      dup: o.duplicates,
      skipped: o.skipped,
    });
    if (conn.length) {
      msg += this.i18n.t('proxy.bulk.netTest', { good, total: conn.length });
      if (bad.length) {
        msg += this.i18n.t('proxy.bulk.failSaved');
      }
    }
    this.bulkMsg = msg;
    this.bulkConnFailures = bad.map((c) => ({
      key: `${c.scheme}:${c.host}:${c.port}`,
      scheme: c.scheme,
      host: c.host,
      port: c.port,
      detail: c.detail ?? null,
    }));
    this.load();
    this.bulkForm.patchValue({ bulkLines: '' });
  }

  editRow(r: ProxyRow) {
    this.http.get<ProxyEditForm>(`${environment.apiBase}/profiles/proxy/${r.id}/edit`).subscribe({
      next: (d) => {
        this.editingId = d.id;
        this.hasPassword = !!d.has_password;
        this.form.reset({
          label: d.label,
          enabled: d.enabled,
          scheme: d.scheme || 'socks5',
          host: d.host || '',
          port: d.port ?? 1080,
          username: d.username || '',
          password: '',
        });
      },
      error: (e) => this.toast.error(e?.error?.detail || this.i18n.t('proxy.loadErr')),
    });
  }

  cancelEdit() {
    this.editingId = null;
    this.hasPassword = false;
    this.form.reset({
      label: '',
      enabled: false,
      scheme: 'socks5',
      host: '',
      port: 1080,
      username: '',
      password: '',
    });
  }

  deleteRow(r: ProxyRow) {
    const ok = window.confirm(this.i18n.t('proxy.confirmDelete', { label: r.label }));
    if (!ok) return;
    this.http.delete(`${environment.apiBase}/profiles/proxy/${r.id}`).subscribe({
      next: () => {
        this.toast.success(this.i18n.t('proxy.deleted', { label: r.label }));
        if (this.editingId === r.id) this.cancelEdit();
        this.load();
      },
      error: (e) => this.toast.error(e?.error?.detail || this.i18n.t('proxy.delErr')),
    });
  }

  save() {
    const v = this.form.getRawValue();
    const passwordRaw = (v.password ?? '').toString();
    const usernameRaw = (v.username ?? '').toString().trim();
    const body: Record<string, unknown> = {
      label: v.label,
      enabled: v.enabled,
      scheme: v.scheme,
      host: v.host || null,
      port: v.port,
      username: usernameRaw || null,
      // En édition, mot de passe vide => le backend conservera celui déjà chiffré.
      password: passwordRaw || null,
      bypass_domains: [],
      connect_timeout_ms: 15000,
    };
    const req = this.editingId
      ? this.http.put(`${environment.apiBase}/profiles/proxy/${this.editingId}`, body)
      : this.http.post(`${environment.apiBase}/profiles/proxy`, body);
    req.subscribe({
      next: () => {
        this.toast.success(this.editingId ? this.i18n.t('proxy.updated') : this.i18n.t('proxy.saved'));
        this.cancelEdit();
        this.load();
      },
      error: (e) => this.toast.error(e?.error?.detail || this.i18n.t('proxy.saveErr')),
    });
  }
}
