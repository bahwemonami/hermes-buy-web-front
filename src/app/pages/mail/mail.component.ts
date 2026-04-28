import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatTableModule } from '@angular/material/table';
import { MatSelectModule } from '@angular/material/select';
import { environment } from '../../../environments/environment';
import { PageHeaderComponent } from '../../components/page-header/page-header.component';
import { ToastService } from '../../core/toast.service';
import { I18nService } from '../../core/i18n.service';
import { TranslatePipe } from '../../ui/translate.pipe';

interface MailRow {
  id: string;
  label: string;
  provider_type: string;
}

interface MailEditForm {
  id: string;
  label: string;
  provider_type: string;
  imap_host: string | null;
  imap_port: number;
  imap_username: string | null;
  imap_mailbox: string;
  allowed_senders: string[];
  subject_filters: string[];
  has_imap_secret: boolean;
}

@Component({
  selector: 'app-mail',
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
    PageHeaderComponent,
    TranslatePipe,
  ],
  template: `
    <div class="page">
      <app-page-header [title]="'mail.title' | translate" [subtitle]="'mail.subtitle' | translate" />

      <mat-card class="card-elevated" appearance="outlined">
        <mat-card-content>
          <form [formGroup]="f" (ngSubmit)="save()" class="form-section" novalidate>
            <section class="form-section">
              <h3 class="form-section__title">
                {{ editingId ? ('mail.editProf' | translate) : ('mail.newProf' | translate) }}
              </h3>
              @if (editingId && hasSecret) {
                <p class="form-section__hint">
                  {{ 'mail.secretKeep' | translate }}
                </p>
              }

              <div class="form-row">
                <mat-form-field appearance="outline" subscriptSizing="dynamic">
                  <mat-label>{{ 'mail.label' | translate }}</mat-label>
                  <input matInput formControlName="label" [placeholder]="'mail.labelPh' | translate" />
                </mat-form-field>
                <mat-form-field appearance="outline" subscriptSizing="dynamic">
                  <mat-label>{{ 'mail.provider' | translate }}</mat-label>
                  <mat-select formControlName="provider_type">
                    <mat-option value="imap_generic">{{ 'mail.imapGen' | translate }}</mat-option>
                    <mat-option value="gmail_app_password">{{ 'mail.gmail' | translate }}</mat-option>
                    <mat-option value="outlook_imap">{{ 'mail.outlook' | translate }}</mat-option>
                  </mat-select>
                </mat-form-field>
              </div>

              <div class="form-row">
                <mat-form-field appearance="outline" subscriptSizing="dynamic" style="flex:2 1 18rem">
                  <mat-label>{{ 'mail.imapHost' | translate }}</mat-label>
                  <input matInput formControlName="host" placeholder="imap.gmail.com" />
                </mat-form-field>
                <mat-form-field appearance="outline" subscriptSizing="dynamic" style="flex:1 1 6rem">
                  <mat-label>{{ 'mail.imapPort' | translate }}</mat-label>
                  <input matInput type="number" formControlName="port" />
                </mat-form-field>
              </div>

              <div class="form-row">
                <mat-form-field appearance="outline" subscriptSizing="dynamic">
                  <mat-label>{{ 'mail.user' | translate }}</mat-label>
                  <input matInput formControlName="user" autocomplete="off" />
                </mat-form-field>
                <mat-form-field appearance="outline" subscriptSizing="dynamic">
                  <mat-label>{{ editingId ? ('mail.secretEdit' | translate) : ('mail.secret' | translate) }}</mat-label>
                  <input matInput type="password" formControlName="secret" autocomplete="new-password" />
                </mat-form-field>
              </div>

              <mat-form-field appearance="outline" subscriptSizing="dynamic">
                <mat-label>{{ 'mail.senders' | translate }}</mat-label>
                <input matInput formControlName="senders" />
                <mat-hint>{{ 'mail.sendersHint' | translate }}</mat-hint>
              </mat-form-field>
            </section>

            <div class="form-actions">
              <button mat-flat-button color="primary" [disabled]="f.invalid" type="submit">
                {{ editingId ? ('mail.update' | translate) : ('mail.create' | translate) }}
              </button>
              @if (editingId) {
                <button mat-button type="button" (click)="cancelEdit()">{{ 'mail.cancelEdit' | translate }}</button>
              }
            </div>
          </form>

          <div class="table-block">
            <h3 class="form-section__title" style="margin-bottom:0.75rem">{{ 'mail.tableTitle' | translate }}</h3>
            <div class="table-in-card">
              <table mat-table [dataSource]="rows">
                <ng-container matColumnDef="label">
                  <th mat-header-cell *matHeaderCellDef>{{ 'mail.col.label' | translate }}</th>
                  <td mat-cell *matCellDef="let r">{{ r.label }}</td>
                </ng-container>
                <ng-container matColumnDef="type">
                  <th mat-header-cell *matHeaderCellDef>{{ 'mail.col.type' | translate }}</th>
                  <td mat-cell *matCellDef="let r">{{ r.provider_type }}</td>
                </ng-container>
                <ng-container matColumnDef="act">
                  <th mat-header-cell *matHeaderCellDef style="text-align:right"></th>
                  <td mat-cell *matCellDef="let r" style="text-align:right">
                    <div class="row-actions">
                      <button mat-stroked-button type="button" (click)="editRow(r)">{{ 'hermes.edit' | translate }}</button>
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
                <p class="table-empty">{{ 'mail.empty' | translate }}</p>
              }
            </div>
          </div>
        </mat-card-content>
      </mat-card>
    </div>
  `,
  styles: [
    `
      .row-actions {
        display: inline-flex;
        gap: 0.5rem;
        flex-wrap: wrap;
        justify-content: flex-end;
      }
    `,
  ],
})
export class MailComponent implements OnInit {
  cols = ['label', 'type', 'act'];
  rows: MailRow[] = [];
  editingId: string | null = null;
  hasSecret = false;
  private readonly http = inject(HttpClient);
  private readonly fb = inject(FormBuilder);
  private readonly toast = inject(ToastService);
  private readonly i18n = inject(I18nService);
  f = this.fb.group({
    label: ['', Validators.required],
    provider_type: ['imap_generic', Validators.required],
    host: ['imap.gmail.com', Validators.required],
    port: [993, Validators.required],
    user: ['', Validators.required],
    secret: ['', Validators.required],
    senders: ['customer-service@ecommerce.hermes.com', Validators.required],
  });
  ngOnInit() {
    this.load();
  }
  load() {
    this.http.get<MailRow[]>(`${environment.apiBase}/profiles/mail`).subscribe((d) => (this.rows = d));
  }

  editRow(r: MailRow) {
    this.http.get<MailEditForm>(`${environment.apiBase}/profiles/mail/${r.id}/edit`).subscribe({
      next: (d) => {
        this.editingId = d.id;
        this.hasSecret = !!d.has_imap_secret;
        this.f.reset({
          label: d.label,
          provider_type: d.provider_type,
          host: d.imap_host || '',
          port: d.imap_port || 993,
          user: d.imap_username || '',
          secret: '',
          senders: (d.allowed_senders || []).join('|'),
        });
        if (this.hasSecret) {
          this.f.controls.secret.removeValidators(Validators.required);
        } else {
          this.f.controls.secret.addValidators(Validators.required);
        }
        this.f.controls.secret.updateValueAndValidity();
      },
      error: (e) => this.toast.error(e?.error?.detail || this.i18n.t('mail.loadErr')),
    });
  }

  cancelEdit() {
    this.editingId = null;
    this.hasSecret = false;
    this.f.controls.secret.addValidators(Validators.required);
    this.f.controls.secret.updateValueAndValidity();
    this.f.reset({
      label: '',
      provider_type: 'imap_generic',
      host: 'imap.gmail.com',
      port: 993,
      user: '',
      secret: '',
      senders: 'customer-service@ecommerce.hermes.com',
    });
  }

  deleteRow(r: MailRow) {
    const ok = window.confirm(this.i18n.t('mail.confirmDelete', { label: r.label }));
    if (!ok) return;
    this.http.delete(`${environment.apiBase}/profiles/mail/${r.id}`).subscribe({
      next: () => {
        this.toast.success(this.i18n.t('mail.deleted', { label: r.label }));
        if (this.editingId === r.id) this.cancelEdit();
        this.load();
      },
      error: (e) => this.toast.error(e?.error?.detail || this.i18n.t('mail.delErr')),
    });
  }

  save() {
    const v = this.f.getRawValue();
    const body: Record<string, unknown> = {
      label: v.label,
      provider_type: v.provider_type,
      oauth: null,
      imap: {
        host: v.host,
        port: v.port,
        ssl_mode: 'ssl',
        auth_type: 'password',
        username: v.user,
        secret: (v.secret ?? '').toString(),
        mailbox: 'INBOX',
      },
      allowed_senders: (v.senders ?? '')
        .split('|')
        .map((s) => s.trim())
        .filter(Boolean),
      subject_filters: ['code', 'verification'],
      max_wait_seconds: 120,
      poll_interval_seconds: 10,
      poll_backoff_max_seconds: 60,
      mark_as_read_after_fetch: false,
    };
    const req = this.editingId
      ? this.http.put(`${environment.apiBase}/profiles/mail/${this.editingId}`, body)
      : this.http.post(`${environment.apiBase}/profiles/mail`, body);
    req.subscribe({
      next: () => {
        this.toast.success(this.editingId ? this.i18n.t('mail.updated') : this.i18n.t('mail.created'));
        this.cancelEdit();
        this.load();
      },
      error: (e) => this.toast.error(e?.error?.detail || this.i18n.t('mail.saveErr')),
    });
  }
}
