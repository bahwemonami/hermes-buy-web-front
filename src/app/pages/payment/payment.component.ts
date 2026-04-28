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

@Component({
  selector: 'app-payment',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatTableModule,
    MatSelectModule,
    PageHeaderComponent,
    TranslatePipe,
  ],
  template: `
    <div class="page">
      <app-page-header [title]="'payment.title' | translate" [subtitle]="'payment.subtitle' | translate" />

      <mat-card class="card-elevated" appearance="outlined">
        <mat-card-content>
          <form [formGroup]="f" (ngSubmit)="save()" class="form-section" novalidate>
            <section class="form-section">
              <h3 class="form-section__title">
                {{ editingId ? ('payment.edit' | translate) : ('payment.new' | translate) }}
              </h3>

              <div class="form-row">
                <mat-form-field appearance="outline" subscriptSizing="dynamic">
                  <mat-label>{{ 'payment.label' | translate }}</mat-label>
                  <input matInput formControlName="label" [placeholder]="'payment.labelPh' | translate" />
                </mat-form-field>
                <mat-form-field appearance="outline" subscriptSizing="dynamic">
                  <mat-label>{{ 'payment.hermesAcc' | translate }}</mat-label>
                  <mat-select formControlName="hermes_profile_id" required>
                    @for (h of hermesProfiles; track h.id) {
                      <mat-option [value]="h.id">
                        {{ h.label }} — <span class="font-mono-numeric">{{ h.email_masked }}</span>
                      </mat-option>
                    }
                  </mat-select>
                  <mat-hint>{{ 'payment.hermesHint' | translate }}</mat-hint>
                </mat-form-field>
              </div>

              <mat-form-field appearance="outline" subscriptSizing="dynamic">
                <mat-label>{{ 'payment.holder' | translate }}</mat-label>
                <input matInput formControlName="cardholder_name" autocomplete="cc-name" />
              </mat-form-field>

              <div class="form-row">
                <mat-form-field appearance="outline" subscriptSizing="dynamic" style="flex:2 1 18rem">
                  <mat-label>{{ 'payment.pan' | translate }}</mat-label>
                  <input
                    matInput
                    formControlName="pan"
                    autocomplete="cc-number"
                    inputmode="numeric"
                    placeholder="XXXX XXXX XXXX XXXX"
                  />
                </mat-form-field>
                <mat-form-field appearance="outline" subscriptSizing="dynamic" style="flex:1 1 6rem">
                  <mat-label>{{ 'payment.expiry' | translate }}</mat-label>
                  <input matInput formControlName="expiry" autocomplete="cc-exp" placeholder="12/29" />
                </mat-form-field>
                <mat-form-field appearance="outline" subscriptSizing="dynamic" style="flex:1 1 6rem">
                  <mat-label>{{ 'payment.cvv' | translate }}</mat-label>
                  <input
                    matInput
                    type="password"
                    formControlName="cvv"
                    autocomplete="cc-csc"
                    inputmode="numeric"
                    maxlength="4"
                  />
                </mat-form-field>
              </div>
            </section>

            <div class="form-actions">
              <button mat-flat-button color="primary" [disabled]="f.invalid" type="submit">
                {{ editingId ? ('payment.update' | translate) : ('payment.save' | translate) }}
              </button>
              @if (editingId) {
                <button mat-button type="button" (click)="cancelEdit()">{{ 'payment.cancelEdit' | translate }}</button>
              }
            </div>
          </form>

          <div class="table-block">
            <h3 class="form-section__title" style="margin-bottom:0.75rem">{{ 'payment.tableTitle' | translate }}</h3>
            <div class="table-in-card">
              <table mat-table [dataSource]="rows">
                <ng-container matColumnDef="label">
                  <th mat-header-cell *matHeaderCellDef>{{ 'payment.label' | translate }}</th>
                  <td mat-cell *matCellDef="let r">{{ r.label }}</td>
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
                <p class="table-empty">{{ 'payment.empty' | translate }}</p>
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
export class PaymentComponent implements OnInit {
  cols = ['label', 'act'];
  rows: any[] = [];
  hermesProfiles: any[] = [];
  editingId: string | null = null;
  private readonly http = inject(HttpClient);
  private readonly fb = inject(FormBuilder);
  private readonly toast = inject(ToastService);
  private readonly i18n = inject(I18nService);
  f = this.fb.group({
    label: ['', Validators.required],
    hermes_profile_id: ['', Validators.required],
    cardholder_name: ['', Validators.required],
    pan: ['', Validators.required],
    expiry: ['', Validators.required],
    cvv: ['', Validators.required],
  });

  ngOnInit() {
    this.loadHermes();
    this.load();
  }

  loadHermes() {
    this.http.get<any[]>(`${environment.apiBase}/profiles/hermes`).subscribe((d) => (this.hermesProfiles = d));
  }

  load() {
    this.http.get<any[]>(`${environment.apiBase}/profiles/payment-fallback`).subscribe((d) => (this.rows = d));
  }

  editRow(r: any) {
    this.editingId = r.id;
    this.f.patchValue({
      label: r.label,
      hermes_profile_id: r.hermes_profile_id,
      cardholder_name: '',
      pan: '',
      expiry: '',
      cvv: '',
    });
  }

  cancelEdit() {
    this.editingId = null;
    this.f.reset({
      label: '',
      hermes_profile_id: '',
      cardholder_name: '',
      pan: '',
      expiry: '',
      cvv: '',
    });
  }

  save() {
    const v = this.f.getRawValue();
    const body = {
      label: v.label,
      hermes_profile_id: v.hermes_profile_id,
      cardholder_name: v.cardholder_name,
      pan: v.pan,
      expiry: v.expiry,
      cvv: v.cvv,
      billing_address: null,
      linked_instance_ids: [],
    };
    const req = this.editingId
      ? this.http.put(`${environment.apiBase}/profiles/payment-fallback/${this.editingId}`, body)
      : this.http.post(`${environment.apiBase}/profiles/payment-fallback`, body);
    req.subscribe({
      next: () => {
        this.toast.success(this.editingId ? this.i18n.t('payment.updated') : this.i18n.t('payment.created'));
        this.load();
        this.cancelEdit();
      },
      error: (e) => this.toast.error(e?.error?.detail || this.i18n.t('payment.saveErr')),
    });
  }

  deleteRow(r: { id: string; label: string }) {
    const ok = window.confirm(this.i18n.t('payment.confirmDelete', { label: r.label }));
    if (!ok) return;
    this.http.delete(`${environment.apiBase}/profiles/payment-fallback/${r.id}`).subscribe({
      next: () => {
        this.toast.success(this.i18n.t('payment.deleted', { label: r.label }));
        if (this.editingId === r.id) this.cancelEdit();
        this.load();
      },
      error: (e) => this.toast.error(e?.error?.detail || this.i18n.t('payment.delErr')),
    });
  }
}
