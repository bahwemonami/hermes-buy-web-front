import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Moon, Sun } from 'lucide-angular';
import { ThemeService } from '../../core/theme.service';
import { I18nService } from '../../core/i18n.service';
import { AppLucideIconsModule } from '../icons/app-lucide-icons.module';

@Component({
  selector: 'app-theme-toggle',
  standalone: true,
  imports: [CommonModule, AppLucideIconsModule],
  template: `
    <button
      type="button"
      class="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[rgb(var(--color-border))] bg-[rgb(var(--color-card))] text-[rgb(var(--color-fg))] shadow-sm transition hover:bg-[rgb(var(--color-muted)/0.25)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 focus-visible:ring-offset-[rgb(var(--color-canvas))]"
      (click)="theme.toggle()"
      [attr.aria-label]="i18n.t(theme.isDark() ? 'theme.toLight' : 'theme.toDark')"
    >
      @if (theme.isDark()) {
        <lucide-icon [img]="SunIcon" [size]="20" />
      } @else {
        <lucide-icon [img]="MoonIcon" [size]="20" />
      }
    </button>
  `,
})
export class ThemeToggleComponent {
  readonly theme = inject(ThemeService);
  readonly i18n = inject(I18nService);
  readonly SunIcon = Sun;
  readonly MoonIcon = Moon;
}
