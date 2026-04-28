import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatTableModule } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatCardModule } from '@angular/material/card';
import { MatSelectModule } from '@angular/material/select';
import { environment } from '../../../environments/environment';
import { PageHeaderComponent } from '../../components/page-header/page-header.component';
import { ToastService } from '../../core/toast.service';
import { I18nService } from '../../core/i18n.service';
import { TranslatePipe } from '../../ui/translate.pipe';

@Component({
  selector: 'app-hermes',
  standalone: true,
  imports: [
    CommonModule,
    MatTableModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatCardModule,
    MatSelectModule,
    ReactiveFormsModule,
    PageHeaderComponent,
    TranslatePipe,
  ],
  template: `
    <div class="page">
      <app-page-header [title]="'hermes.title' | translate" [subtitle]="'hermes.subtitle' | translate" />

      <mat-card class="card-elevated" appearance="outlined">
        <mat-card-content>
          <form [formGroup]="bulkForm" (ngSubmit)="submitBulk()" class="form-section" novalidate>
            <section class="form-section">
              <h3 class="form-section__title">{{ 'hermes.bulk' | translate }}</h3>
              <p class="form-section__hint">
                {{ 'hermes.bulkHint' | translate }}
              </p>
              <p class="form-section__hint form-section__hint--warn">
                {{ 'hermes.bulkWarn' | translate }}
              </p>

              <div
                class="drop-zone"
                [class.drop-zone--active]="dragOver()"
                (dragover)="onDragOver($event)"
                (dragleave)="onDragLeave($event)"
                (drop)="onDropFile($event)"
              >
                <mat-form-field appearance="outline" subscriptSizing="dynamic">
                  <mat-label>{{ 'hermes.lines' | translate }}</mat-label>
                  <textarea
                    matInput
                    rows="8"
                    formControlName="lines"
                    placeholder="compte&#64;mail.com:votreMotDePasse"
                  ></textarea>
                </mat-form-field>

                <div class="drop-zone__footer">
                  <label class="file-button">
                    <input type="file" accept=".txt,.csv,text/plain" (change)="onFile($event)" />
                    {{ 'hermes.importFile' | translate }}
                  </label>
                  <span class="drop-zone__hint">{{ 'hermes.dropHint' | translate }}</span>
                </div>
              </div>
            </section>

            <div class="form-actions">
              <button
                mat-flat-button
                color="primary"
                type="submit"
                [disabled]="!bulkForm.value.lines?.trim()"
              >
                {{ 'hermes.importBtn' | translate }}
              </button>
            </div>

            @if (bulkMsg) {
              <p class="form-msg form-msg--ok" role="status">{{ bulkMsg }}</p>
            }
            @if (bulkErrors.length) {
              <div class="form-msg form-msg--err" role="alert">
                <strong>{{ 'hermes.errTitle' | translate }}</strong>
                <ul class="error-list">
                  @for (e of bulkErrors; track e) {
                    <li>{{ e }}</li>
                  }
                </ul>
              </div>
            }
          </form>

          <div class="table-block">
            <h3 class="form-section__title" style="margin-bottom:0.75rem">{{ 'hermes.tableTitle' | translate }}</h3>
            <div class="table-in-card">
              <table mat-table [dataSource]="rows">
                <ng-container matColumnDef="label">
                  <th mat-header-cell *matHeaderCellDef>{{ 'hermes.col.label' | translate }}</th>
                  <td mat-cell *matCellDef="let r">{{ r.label }}</td>
                </ng-container>
                <ng-container matColumnDef="email">
                  <th mat-header-cell *matHeaderCellDef>{{ 'hermes.col.email' | translate }}</th>
                  <td mat-cell *matCellDef="let r">
                    <span class="font-mono-numeric">{{ r.email_masked }}</span>
                  </td>
                </ng-container>
                <ng-container matColumnDef="actions">
                  <th mat-header-cell *matHeaderCellDef style="text-align:right"></th>
                  <td mat-cell *matCellDef="let r" style="text-align:right">
                    <div class="row-actions">
                      <button mat-stroked-button type="button" (click)="openEdit(r)">{{ 'hermes.edit' | translate }}</button>
                      <button mat-stroked-button color="warn" type="button" (click)="deleteRow(r)">
                        {{ 'hermes.delete' | translate }}
                      </button>
                    </div>
                  </td>
                </ng-container>
                <tr mat-header-row *matHeaderRowDef="cols"></tr>
                <tr mat-row *matRowDef="let r; columns: cols"></tr>
              </table>
              @if (!rows.length) {
                <p class="table-empty">{{ 'hermes.empty' | translate }}</p>
              }
            </div>
          </div>

          @if (editForm) {
            <mat-card class="card-elevated edit-card" appearance="outlined">
              <mat-card-content>
                <h3 class="form-section__title">{{ 'hermes.editTitle' | translate: { label: editingLabel } }}</h3>
                <form [formGroup]="editForm" (ngSubmit)="saveEdit()" class="form-section" novalidate>
                  <div class="form-row">
                    <mat-form-field appearance="outline" subscriptSizing="dynamic">
                      <mat-label>{{ 'hermes.col.label' | translate }}</mat-label>
                      <input matInput formControlName="label" />
                    </mat-form-field>
                    <mat-form-field appearance="outline" subscriptSizing="dynamic">
                      <mat-label>{{ 'hermes.col.email' | translate }}</mat-label>
                      <input matInput type="email" formControlName="email" />
                    </mat-form-field>
                  </div>
                  <div class="form-row">
                    <mat-form-field appearance="outline" subscriptSizing="dynamic">
                      <mat-label>{{ 'hermes.country' | translate }}</mat-label>
                      <input matInput formControlName="country_code" />
                    </mat-form-field>
                    <mat-form-field appearance="outline" subscriptSizing="dynamic">
                      <mat-label>{{ 'hermes.language' | translate }}</mat-label>
                      <input matInput formControlName="language_code" />
                    </mat-form-field>
                  </div>
                  <mat-form-field appearance="outline" subscriptSizing="dynamic" class="full-width">
                    <mat-label>{{ 'hermes.baseUrl' | translate }}</mat-label>
                    <input matInput formControlName="base_url" />
                  </mat-form-field>

                  <h4 class="form-section__subtitle">{{ 'hermes.ship' | translate }}</h4>
                  <div class="form-row">
                    <mat-form-field appearance="outline" subscriptSizing="dynamic">
                      <mat-label>{{ 'hermes.civility' | translate }}</mat-label>
                      <mat-select formControlName="civility">
                        <mat-option [value]="''">—</mat-option>
                        @for (c of civilities; track c) {
                          <mat-option [value]="c">{{ c }}</mat-option>
                        }
                      </mat-select>
                    </mat-form-field>
                    <mat-form-field appearance="outline" subscriptSizing="dynamic">
                      <mat-label>{{ 'hermes.first' | translate }}</mat-label>
                      <input matInput formControlName="first_name" />
                    </mat-form-field>
                    <mat-form-field appearance="outline" subscriptSizing="dynamic">
                      <mat-label>{{ 'hermes.last' | translate }}</mat-label>
                      <input matInput formControlName="last_name" />
                    </mat-form-field>
                  </div>
                  <mat-form-field appearance="outline" subscriptSizing="dynamic" class="full-width">
                    <mat-label>{{ 'hermes.line1' | translate }}</mat-label>
                    <input matInput formControlName="line1" />
                  </mat-form-field>
                  <mat-form-field appearance="outline" subscriptSizing="dynamic" class="full-width">
                    <mat-label>{{ 'hermes.line2' | translate }}</mat-label>
                    <input matInput formControlName="line2" />
                  </mat-form-field>
                  <div class="form-row">
                    <mat-form-field appearance="outline" subscriptSizing="dynamic">
                      <mat-label>{{ 'hermes.postal' | translate }}</mat-label>
                      <input matInput formControlName="postal_code" />
                    </mat-form-field>
                    <mat-form-field appearance="outline" subscriptSizing="dynamic">
                      <mat-label>{{ 'hermes.city' | translate }}</mat-label>
                      <input matInput formControlName="city" />
                    </mat-form-field>
                    <mat-form-field appearance="outline" subscriptSizing="dynamic">
                      <mat-label>{{ 'hermes.countryShip' | translate }}</mat-label>
                      <input matInput formControlName="country" />
                    </mat-form-field>
                  </div>
                  <mat-form-field appearance="outline" subscriptSizing="dynamic">
                    <mat-label>{{ 'hermes.phone' | translate }}</mat-label>
                    <input matInput formControlName="phone" />
                  </mat-form-field>
                  <mat-form-field appearance="outline" subscriptSizing="dynamic" class="full-width">
                    <mat-label>{{ 'hermes.notes' | translate }}</mat-label>
                    <input matInput formControlName="operator_notes" />
                  </mat-form-field>
                  <mat-form-field appearance="outline" subscriptSizing="dynamic" class="full-width">
                    <mat-label>{{ 'hermes.newPwd' | translate }}</mat-label>
                    <input matInput type="password" formControlName="password" autocomplete="new-password" />
                  </mat-form-field>
                  <div class="form-actions">
                    <button mat-flat-button color="primary" type="submit" [disabled]="editForm.invalid">
                      {{ 'hermes.save' | translate }}
                    </button>
                    <button mat-button type="button" (click)="cancelEdit()">{{ 'hermes.cancel' | translate }}</button>
                  </div>
                </form>
              </mat-card-content>
            </mat-card>
          }
        </mat-card-content>
      </mat-card>
    </div>
  `,
  styles: [
    `
      .drop-zone__footer {
        display: flex;
        flex-wrap: wrap;
        gap: 0.75rem;
        align-items: center;
      }
      .drop-zone__hint {
        font-size: 0.8125rem;
        color: rgb(var(--color-fg-muted));
      }
      .error-list {
        margin: 0.5rem 0 0;
        padding-left: 1.25rem;
        font-size: 0.8125rem;
      }
      .edit-card {
        margin-top: 1.5rem;
      }
      .form-section__subtitle {
        margin: 1rem 0 0.5rem;
        font-size: 0.9375rem;
        font-weight: 600;
      }
      .full-width {
        width: 100%;
      }
      .form-section__hint--warn {
        color: rgb(180 83 9);
      }
      [data-theme='dark'] .form-section__hint--warn {
        color: rgb(250 204 21);
      }
      code {
        font-family: 'JetBrains Mono', ui-monospace, monospace;
        font-size: 0.8125rem;
        padding: 0.05em 0.35em;
        border-radius: 0.375rem;
        background: rgb(var(--color-muted) / 0.4);
      }
      .row-actions {
        display: inline-flex;
        gap: 0.5rem;
        flex-wrap: wrap;
        justify-content: flex-end;
      }
    `,
  ],
})
export class HermesComponent implements OnInit {
  cols = ['label', 'email', 'actions'];
  rows: any[] = [];
  bulkMsg = '';
  bulkErrors: string[] = [];
  readonly dragOver = signal(false);
  editingId: string | null = null;
  editingLabel = '';
  editForm: ReturnType<FormBuilder['group']> | null = null;
  civilities = ['M.', 'Mme', 'Mlle'];
  private readonly http = inject(HttpClient);
  private readonly fb = inject(FormBuilder);
  private readonly toast = inject(ToastService);
  private readonly i18n = inject(I18nService);
  bulkForm = this.fb.group({
    lines: [''],
  });

  ngOnInit() {
    this.load();
  }

  load() {
    this.http.get<any[]>(`${environment.apiBase}/profiles/hermes`).subscribe((d) => (this.rows = d));
  }

  onFile(ev: Event) {
    const input = ev.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    this.ingestTextFile(file);
    input.value = '';
  }

  onDragOver(ev: DragEvent): void {
    ev.preventDefault();
    this.dragOver.set(true);
  }

  onDragLeave(ev: DragEvent): void {
    ev.preventDefault();
    this.dragOver.set(false);
  }

  onDropFile(ev: DragEvent): void {
    ev.preventDefault();
    this.dragOver.set(false);
    const file = ev.dataTransfer?.files?.[0];
    if (!file) return;
    this.ingestTextFile(file);
  }

  private ingestTextFile(file: File): void {
    if (file.size > 256 * 1024) {
      this.bulkMsg = this.i18n.t('hermes.fileBig');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result ?? '');
      this.bulkForm.patchValue({ lines: text });
    };
    reader.readAsText(file, 'UTF-8');
  }

  cancelEdit() {
    this.editingId = null;
    this.editForm = null;
    this.editingLabel = '';
  }

  openEdit(row: { id: string; label: string }) {
    this.editingId = row.id;
    this.editingLabel = row.label;
    this.editForm = null;
    this.http.get<any>(`${environment.apiBase}/profiles/hermes/${row.id}/edit`).subscribe({
      next: (d) => {
        const ship = d.shipping || {};
        this.editForm = this.fb.group({
          label: [d.label || '', Validators.required],
          email: [d.email || '', [Validators.required, Validators.email]],
          country_code: [d.country_code || 'FR', Validators.required],
          language_code: [d.language_code || 'fr', Validators.required],
          base_url: [d.base_url || '', Validators.required],
          civility: [ship.civility || ''],
          first_name: [ship.first_name || ship.given_name || ''],
          last_name: [ship.last_name || ship.family_name || ''],
          line1: [ship.line1 || '', Validators.required],
          line2: [ship.line2 || ''],
          postal_code: [ship.postal_code || '', Validators.required],
          city: [ship.city || '', Validators.required],
          country: [ship.country || 'FR', Validators.required],
          phone: [ship.phone || '', Validators.required],
          operator_notes: [d.operator_notes || ''],
          password: [''],
        });
      },
      error: (e) => this.toast.error(e.error?.detail || this.i18n.t('mail.loadErr')),
    });
  }

  deleteRow(row: { id: string; label: string }) {
    const ok = window.confirm(this.i18n.t('hermes.confirmDelete', { label: row.label }));
    if (!ok) return;
    this.http.delete(`${environment.apiBase}/profiles/hermes/${row.id}`).subscribe({
      next: () => {
        this.toast.success(this.i18n.t('hermes.deleted', { label: row.label }));
        if (this.editingId === row.id) this.cancelEdit();
        this.load();
      },
      error: (e) => this.toast.error(e?.error?.detail || this.i18n.t('mail.delErr')),
    });
  }

  saveEdit() {
    if (!this.editForm || !this.editingId || this.editForm.invalid) return;
    const v = this.editForm.getRawValue();
    const body: Record<string, unknown> = {
      label: v.label,
      email: v.email,
      country_code: v.country_code,
      language_code: v.language_code,
      base_url: v.base_url,
      operator_notes: v.operator_notes || null,
      shipping: {
        line1: v.line1,
        line2: v.line2 || null,
        postal_code: v.postal_code,
        city: v.city,
        country: v.country,
        phone: v.phone,
        first_name: v.first_name || null,
        last_name: v.last_name || null,
        civility: v.civility || null,
      },
    };
    const pwd = String(v.password || '').trim();
    if (pwd) body['password'] = pwd;
    this.http.put(`${environment.apiBase}/profiles/hermes/${this.editingId}`, body).subscribe({
      next: () => {
        this.toast.success(this.i18n.t('hermes.profileSaved'));
        this.cancelEdit();
        this.load();
      },
      error: (e) => this.toast.error(e.error?.detail || this.i18n.t('mail.saveErr')),
    });
  }

  submitBulk() {
    this.bulkMsg = '';
    this.bulkErrors = [];
    const raw = (this.bulkForm.value.lines ?? '').trim();
    if (!raw) return;
    const lines = raw.split(/\r?\n/).filter((l) => l.trim());
    if (lines.length > 1000) {
      this.bulkMsg = this.i18n.t('campaigns.maxLines');
      return;
    }
    this.http.post<any>(`${environment.apiBase}/profiles/hermes/bulk`, { lines }).subscribe({
      next: (o) => {
        this.bulkMsg = this.i18n.t('hermes.bulkResult', { c: o.created ?? 0, s: o.skipped ?? 0 });
        this.toast.success(this.bulkMsg);
        if ((o.created ?? 0) > 0) {
          this.toast.info(this.i18n.t('hermes.bulkInfoToast'));
        }
        this.bulkErrors = o.errors ?? [];
        this.load();
        this.bulkForm.patchValue({ lines: '' });
      },
      error: (e) => (this.bulkMsg = e.error?.detail || this.i18n.t('hermes.importErr')),
    });
  }
}
