import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { X } from 'lucide-angular';
import { ToastService, type ToastMessage } from '../../core/toast.service';
import { AppLucideIconsModule } from '../icons/app-lucide-icons.module';
import { TranslatePipe } from '../translate.pipe';

@Component({
  selector: 'app-toast-stack',
  standalone: true,
  imports: [CommonModule, AppLucideIconsModule, TranslatePipe],
  template: `
    <div class="toast-stack pointer-events-none fixed bottom-6 right-6 z-[500] flex max-w-sm flex-col gap-2">
      @for (t of toast.messages(); track t.id) {
        <div
          role="alert"
          class="pointer-events-auto flex translate-y-0 items-start gap-3 rounded-2xl border px-4 py-3 opacity-100 shadow-lg backdrop-blur-md transition-all duration-200"
          [ngClass]="variantClass(t.variant)"
        >
          <p class="min-w-0 flex-1 text-sm font-medium leading-snug">{{ t.text }}</p>
          <button
            type="button"
            class="rounded-lg p-1 opacity-70 hover:bg-black/10 hover:opacity-100 dark:hover:bg-white/10"
            (click)="toast.dismiss(t.id)"
            [attr.aria-label]="'common.close' | translate"
          >
            <lucide-icon [img]="XIcon" [size]="18" />
          </button>
        </div>
      }
    </div>
  `,
})
export class ToastStackComponent {
  readonly toast = inject(ToastService);
  readonly XIcon = X;

  variantClass(v: ToastMessage['variant']): Record<string, boolean> {
    return {
      'border-emerald-500/30 bg-emerald-500/15 text-emerald-950 dark:text-emerald-50': v === 'success',
      'border-rose-500/35 bg-rose-500/15 text-rose-950 dark:text-rose-50': v === 'error',
      'border-sky-500/30 bg-sky-500/12 text-sky-950 dark:text-sky-50': v === 'info',
    };
  }
}
