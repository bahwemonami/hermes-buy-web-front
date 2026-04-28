import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { MatTableModule } from '@angular/material/table';
import { PageHeaderComponent } from '../../components/page-header/page-header.component';
import { environment } from '../../../environments/environment';
import { apiErrorMessage } from '../../core/http-errors';
import { ToastService } from '../../core/toast.service';
import { I18nService } from '../../core/i18n.service';
import { TranslatePipe } from '../../ui/translate.pipe';

@Component({
  selector: 'app-events',
  standalone: true,
  imports: [CommonModule, RouterLink, MatTableModule, PageHeaderComponent, TranslatePipe],
  templateUrl: './events.component.html',
})
export class EventsComponent implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly toast = inject(ToastService);
  private readonly i18n = inject(I18nService);

  readonly publicDemo = environment.publicDemo;

  readonly rows = signal<Record<string, unknown>[]>([]);
  readonly loading = signal(true);
  readonly loadError = signal<string | null>(null);
  readonly clearing = signal(false);

  readonly filterText = signal('');
  readonly detail = signal<Record<string, unknown> | null>(null);

  readonly displayCols = ['t', 'm', 'c', 'a'];

  readonly filtered = computed(() => {
    const q = this.filterText().trim().toLowerCase();
    const list = this.rows();
    if (!q) return list;
    return list.filter((e) => {
      const blob = `${e['type'] ?? ''} ${e['event_type'] ?? ''} ${e['message'] ?? ''}`.toLowerCase();
      return blob.includes(q);
    });
  });

  onFilterInput(ev: Event): void {
    const el = ev.target as HTMLInputElement | null;
    this.filterText.set(el?.value ?? '');
  }

  ngOnInit(): void {
    this.reload();
  }

  reload(): void {
    this.loading.set(true);
    this.loadError.set(null);
    this.http.get<Record<string, unknown>[]>(`${environment.apiBase}/events?limit=200`).subscribe({
      next: (d) => {
        this.rows.set(d);
        this.loading.set(false);
      },
      error: (err: unknown) => {
        this.rows.set([]);
        this.loading.set(false);
        const httpErr = err instanceof HttpErrorResponse ? err : null;
        if (httpErr?.status !== 401) {
          this.loadError.set(apiErrorMessage(err));
        }
      },
    });
  }

  select(row: Record<string, unknown>): void {
    this.detail.set(row);
  }

  clearDetail(): void {
    this.detail.set(null);
  }

  payloadPretty(row: Record<string, unknown>): string {
    const p = row['payload'];
    if (p === undefined || p === null) return this.i18n.t('common.none');
    try {
      return JSON.stringify(p, null, 2);
    } catch {
      return String(p);
    }
  }

  clearStats(): void {
    if (this.clearing()) return;
    const ok = window.confirm(this.i18n.t('home.confirmClear'));
    if (!ok) return;
    this.clearing.set(true);
    this.http.delete<{ deleted: number }>(`${environment.apiBase}/events`).subscribe({
      next: (res) => {
        this.clearing.set(false);
        this.detail.set(null);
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
