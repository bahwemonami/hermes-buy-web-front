import { Component, OnInit, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatSelectModule } from '@angular/material/select';
import { environment } from '../../../environments/environment';
import { PageHeaderComponent } from '../../components/page-header/page-header.component';
import { ToastService } from '../../core/toast.service';
import { apiErrorMessage } from '../../core/http-errors';
import { I18nService } from '../../core/i18n.service';
import { TranslatePipe } from '../../ui/translate.pipe';

const EU_TIMEZONE_DEFS = [
  { value: 'Europe/Paris', key: 'tz.paris' },
  { value: 'Europe/Brussels', key: 'tz.brussels' },
  { value: 'Europe/Zurich', key: 'tz.zurich' },
  { value: 'Europe/Berlin', key: 'tz.berlin' },
  { value: 'Europe/Amsterdam', key: 'tz.amsterdam' },
  { value: 'Europe/Madrid', key: 'tz.madrid' },
  { value: 'Europe/Rome', key: 'tz.rome' },
  { value: 'Europe/Vienna', key: 'tz.vienna' },
  { value: 'Europe/London', key: 'tz.london' },
  { value: 'Europe/Dublin', key: 'tz.dublin' },
] as const;

@Component({
  selector: 'app-settings',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatSelectModule,
    PageHeaderComponent,
    TranslatePipe,
  ],
  template: `
    <div class="page">
      <app-page-header [title]="'settings.title' | translate" [subtitle]="'settings.subtitle' | translate" />

      <mat-card class="card-elevated" appearance="outlined">
        <mat-card-content>
          <form [formGroup]="f" (ngSubmit)="save()" class="form-section" novalidate>
            <section class="form-section">
              <h3 class="form-section__title">{{ 'settings.section.tz' | translate }}</h3>
              <p class="form-section__hint">
                {{ 'settings.section.tzHint' | translate }}
              </p>

              <mat-form-field appearance="outline" subscriptSizing="dynamic">
                <mat-label>{{ 'settings.defaultTz' | translate }}</mat-label>
                <mat-select formControlName="default_timezone">
                  @for (z of zones(); track z.value) {
                    <mat-option [value]="z.value">{{ z.label }}</mat-option>
                  }
                </mat-select>
              </mat-form-field>

              <div class="form-row">
                <mat-form-field appearance="outline" subscriptSizing="dynamic">
                  <mat-label>{{ 'settings.3ds' | translate }}</mat-label>
                  <input matInput type="number" min="1" formControlName="default_3ds_timeout_minutes" />
                </mat-form-field>
                <mat-form-field appearance="outline" subscriptSizing="dynamic">
                  <mat-label>{{ 'settings.sessionTtl' | translate }}</mat-label>
                  <input matInput type="number" min="1" formControlName="session_ttl_minutes" />
                </mat-form-field>
              </div>
            </section>

            <section class="form-section">
              <h3 class="form-section__title">{{ 'settings.section.tg' | translate }}</h3>
              <p class="form-section__hint">
                {{ 'settings.section.tgHint' | translate }}
              </p>

              <mat-form-field appearance="outline" subscriptSizing="dynamic">
                <mat-label>{{ 'settings.tgChat' | translate }}</mat-label>
                <input matInput formControlName="telegram_chat_id" [placeholder]="'settings.tgChatPh' | translate" />
                <mat-hint>{{ 'settings.tgChatHint' | translate }}</mat-hint>
              </mat-form-field>

              <div class="bot-token-row">
                @if (!editingBotToken && hasBotToken) {
                  <p class="bot-token-status bot-token-status--ok">
                    <span class="dot"></span>
                    {{ 'settings.botOk' | translate }}
                  </p>
                  <button mat-stroked-button type="button" (click)="editingBotToken = true">
                    {{ 'settings.changeToken' | translate }}
                  </button>
                }
                @if (!hasBotToken && !editingBotToken) {
                  <p class="bot-token-status">
                    {{ 'settings.noBot' | translate }}
                  </p>
                  <button mat-stroked-button type="button" (click)="editingBotToken = true">
                    {{ 'settings.addToken' | translate }}
                  </button>
                }
                @if (editingBotToken) {
                  <mat-form-field appearance="outline" subscriptSizing="dynamic" class="form-field-full">
                    <mat-label>{{ 'settings.botToken' | translate }}</mat-label>
                    <input
                      matInput
                      type="password"
                      formControlName="telegram_bot_token"
                      autocomplete="new-password"
                    />
                    <mat-hint>{{ 'settings.botTokenHint' | translate }}</mat-hint>
                  </mat-form-field>
                  <button mat-button type="button" (click)="cancelBotEdit()">{{ 'settings.cancel' | translate }}</button>
                }
              </div>
            </section>

            @if (msg) {
              <p class="form-msg form-msg--ok" role="status">{{ msg }}</p>
            }
            @if (err) {
              <p class="form-msg form-msg--err" role="alert">{{ err }}</p>
            }

            <div class="form-actions">
              <button mat-flat-button color="primary" [disabled]="f.invalid" type="submit">
                {{ 'settings.save' | translate }}
              </button>
            </div>
          </form>
        </mat-card-content>
      </mat-card>
    </div>
  `,
  styles: [
    `
      .bot-token-row {
        display: flex;
        flex-direction: column;
        gap: 0.625rem;
        align-items: flex-start;
      }
      .bot-token-status {
        margin: 0;
        font-size: 0.875rem;
        color: rgb(var(--color-fg-muted));
        display: inline-flex;
        align-items: center;
        gap: 0.5rem;
      }
      .bot-token-status--ok {
        color: rgb(var(--color-fg));
        font-weight: 500;
      }
      .bot-token-status .dot {
        width: 0.5rem;
        height: 0.5rem;
        border-radius: 999px;
        background: rgb(16 185 129);
        box-shadow: 0 0 0 3px rgb(16 185 129 / 0.2);
      }
    `,
  ],
})
export class SettingsComponent implements OnInit {
  msg = '';
  err = '';
  readonly zones = computed(() => {
    void this.i18n.locale();
    return EU_TIMEZONE_DEFS.map((z) => ({ value: z.value, label: this.i18n.t(z.key) }));
  });
  hasBotToken = false;
  editingBotToken = false;
  private readonly http = inject(HttpClient);
  private readonly fb = inject(FormBuilder);
  private readonly toast = inject(ToastService);
  private readonly i18n = inject(I18nService);
  f = this.fb.group({
    default_timezone: ['Europe/Paris', Validators.required],
    default_3ds_timeout_minutes: [10, Validators.required],
    session_ttl_minutes: [120, Validators.required],
    telegram_chat_id: [''],
    telegram_bot_token: [''],
  });

  ngOnInit() {
    this.http.get<any>(`${environment.apiBase}/settings/global`).subscribe({
      next: (d) => {
        this.hasBotToken = !!d.has_telegram_bot_token;
        this.editingBotToken = !this.hasBotToken;
        this.f.patchValue({
          default_timezone: d.default_timezone,
          default_3ds_timeout_minutes: d.default_3ds_timeout_minutes,
          session_ttl_minutes: d.session_ttl_minutes,
          telegram_chat_id: d.telegram_chat_id ?? '',
        });
      },
      error: (err: unknown) => {
        const httpErr = err instanceof HttpErrorResponse ? err : null;
        if (httpErr?.status !== 401) {
          this.err = apiErrorMessage(err);
        }
      },
    });
  }

  cancelBotEdit() {
    this.editingBotToken = false;
    this.f.patchValue({ telegram_bot_token: '' });
  }

  save() {
    this.msg = '';
    this.err = '';
    const v = this.f.getRawValue();
    const body: Record<string, unknown> = {
      default_timezone: v.default_timezone,
      default_3ds_timeout_minutes: v.default_3ds_timeout_minutes,
      session_ttl_minutes: v.session_ttl_minutes,
      telegram_chat_id: (v.telegram_chat_id ?? '').trim(),
    };
    if (this.editingBotToken) {
      body['telegram_bot_token'] = (v.telegram_bot_token ?? '').trim();
    }
    this.http.put(`${environment.apiBase}/settings/global`, body).subscribe({
      next: () => {
        this.msg = this.i18n.t('settings.saved');
        this.toast.success(this.i18n.t('settings.toastSaved'));
        this.http.get<any>(`${environment.apiBase}/settings/global`).subscribe({
          next: (d) => {
            this.hasBotToken = !!d.has_telegram_bot_token;
            this.editingBotToken = !this.hasBotToken;
            this.f.patchValue({
              default_timezone: d.default_timezone,
              default_3ds_timeout_minutes: d.default_3ds_timeout_minutes,
              session_ttl_minutes: d.session_ttl_minutes,
              telegram_chat_id: d.telegram_chat_id ?? '',
              telegram_bot_token: '',
            });
          },
        });
      },
      error: (e) => (this.err = e.error?.detail || this.i18n.t('settings.error')),
    });
  }
}
